
"use client";

import {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  LayoutDashboard,
  ShoppingCart,
  Utensils,
  Plus,
  Minus,
  Trash2,
  Pencil,
  LogOut,
  Search,
  Receipt as ReceiptIcon,
  TrendingUp,
  Banknote,
  X,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import type { Food, CartItem, Order } from "@/types/pos";

import PaymentModal from "@/components/pos/PaymentModal";
import Receipt from "@/components/pos/Receipt";

type Tab = "billing" | "sales";

interface ReceiptData {
  receiptNumber: number;
  items: CartItem[];
  total: number;
  amountPaid: number;
  changeAmount: number;
  balanceDue: number;
  date: string;
}

export default function Home() {
  const supabase = useMemo(() => createClient(), []);

  // Authentication states
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Navigation
  const [tab, setTab] = useState<Tab>("billing");
  const [today, setToday] = useState<string | null>(null);

  // Food states
  const [foods, setFoods] = useState<Food[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Cart states
  const [cart, setCart] = useState<CartItem[]>([]);

  // Food form states
  const [showFoodForm, setShowFoodForm] = useState(false);
  const [editingFood, setEditingFood] = useState<Food | null>(null);
  const [foodName, setFoodName] = useState("");
  const [foodPrice, setFoodPrice] = useState("");

  // Sales states
  const [orders, setOrders] = useState<Order[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);

  // Payment states
  const [showPayment, setShowPayment] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Receipt states
  const [receiptData, setReceiptData] =
    useState<ReceiptData | null>(null);

  // Cart calculations
  const total = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + Number(item.price) * item.quantity,
        0
      ),
    [cart]
  );

  const itemCount = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + item.quantity,
        0
      ),
    [cart]
  );

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error("Session error:", error.message);
      }

      setUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  // ==========================================
  // FETCH FOODS
  // ==========================================

  const fetchFoods = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("foods")
      .select("*")
      .order("name");

    if (error) {
      alert("Unable to load foods: " + error.message);
      return;
    }

    setFoods((data ?? []) as Food[]);
  }, [supabase, user]);

  // ==========================================
  // FETCH SALES
  // ==========================================

  const fetchOrders = useCallback(async () => {
    if (!user) return;

    setSalesLoading(true);

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    setSalesLoading(false);

    if (error) {
      alert("Unable to load sales: " + error.message);
      return;
    }

    setOrders((data ?? []) as Order[]);
  }, [supabase, user]);

  // Initial data loading
  useEffect(() => {
    if (user) {
      fetchFoods();
      fetchOrders();
    }
  }, [user, fetchFoods, fetchOrders]);

  // Current date
  useEffect(() => {
    startTransition(() => {
      setToday(new Date().toLocaleDateString("en-CA"));
    });
  }, []);

  // ==========================================
  // LOGIN
  // ==========================================

  async function handleLogin(e: FormEvent) {
    e.preventDefault();

    setLoginError("");
    setLoginLoading(true);

    const { error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

    setLoginLoading(false);

    if (error) {
      setLoginError(error.message);
    }
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setCart([]);
    setReceiptData(null);
    setShowPayment(false);
    setTab("billing");
  }

  // ==========================================
  // FOOD MANAGEMENT
  // ==========================================

  function openFoodForm(food?: Food) {
    setEditingFood(food ?? null);
    setFoodName(food?.name ?? "");
    setFoodPrice(food ? String(food.price) : "");
    setShowFoodForm(true);
  }

  function closeFoodForm() {
    setShowFoodForm(false);
    setEditingFood(null);
    setFoodName("");
    setFoodPrice("");
  }

  async function saveFood(e: FormEvent) {
    e.preventDefault();

    const price = Number(foodPrice);

    if (
      !foodName.trim() ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      alert("Please enter a valid food name and price.");
      return;
    }

    setLoading(true);

    const values = {
      name: foodName.trim(),
      price,
      is_available: true,
    };

    const result = editingFood
      ? await supabase
          .from("foods")
          .update(values)
          .eq("id", editingFood.id)
      : await supabase
          .from("foods")
          .insert(values);

    setLoading(false);

    if (result.error) {
      alert("Unable to save food: " + result.error.message);
      return;
    }

    closeFoodForm();

    await fetchFoods();
  }

  async function deleteFood(id: string) {
    if (
      !confirm("Are you sure you want to delete this food?")
    ) {
      return;
    }

    const { error } = await supabase
      .from("foods")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Unable to delete food: " + error.message);
      return;
    }

    setCart((current) =>
      current.filter((item) => item.food_id !== id)
    );

    await fetchFoods();
  }

  // ==========================================
  // CART MANAGEMENT
  // ==========================================

  function addToCart(food: Food) {
    if (!food.is_available) return;

    setCart((current) => {
      const existing = current.find(
        (item) => item.food_id === food.id
      );

      if (existing) {
        return current.map((item) =>
          item.food_id === food.id
            ? {
                ...item,
                quantity: item.quantity + 1,
              }
            : item
        );
      }

      return [
        ...current,
        {
          food_id: food.id,
          name: food.name,
          price: Number(food.price),
          quantity: 1,
        },
      ];
    });
  }

  function updateQuantity(id: string, amount: number) {
    setCart((current) =>
      current
        .map((item) =>
          item.food_id === id
            ? {
                ...item,
                quantity: item.quantity + amount,
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function clearCart() {
    if (
      cart.length > 0 &&
      !confirm("Are you sure you want to clear this bill?")
    ) {
      return;
    }

    setCart([]);
  }

  // ==========================================
  // PAYMENT PROCESSING
  // ==========================================

  async function handlePayment(amountReceived: number) {
    if (paymentLoading) return;

    if (cart.length === 0) {
      alert("Please add food items to the bill.");
      return;
    }

    if (
      !Number.isFinite(amountReceived) ||
      amountReceived <= 0
    ) {
      alert("Please enter a valid payment amount.");
      return;
    }

    setPaymentLoading(true);

    // Keep a snapshot of the current cart for the receipt.
    const receiptItems = cart.map((item) => ({
      ...item,
    }));

    try {
      const { data, error } = await supabase.rpc(
        "create_pos_order",
        {
          p_items: cart.map((item) => ({
            food_id: item.food_id,
            quantity: item.quantity,
          })),
          p_amount_received: amountReceived,
        }
      );

      if (error) {
        console.error("Payment error:", error);
        alert("Payment failed: " + error.message);
        return;
      }

      if (!data || !data.order_id) {
        alert("Payment was not saved. Please try again.");
        return;
      }

      // Create receipt data from the database response.
      const newReceipt: ReceiptData = {
        receiptNumber: Number(data.receipt_number),
        items: receiptItems,
        total: Number(data.total),
        amountPaid: Number(data.amount_paid),
        changeAmount: Number(data.change_amount),
        balanceDue: Number(data.balance_due),
        date: new Date().toISOString(),
      };

      // Save receipt in state.
      setReceiptData(newReceipt);

      // Clear the current cart.
      setCart([]);

      // Close payment modal.
      setShowPayment(false);

      // Refresh sales history.
      await fetchOrders();
    } catch (error) {
      console.error("Unexpected payment error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "An unexpected payment error occurred."
      );
    } finally {
      setPaymentLoading(false);
    }
  }

  // ==========================================
  // FILTERING AND SALES CALCULATIONS
  // ==========================================

  const filteredFoods = foods.filter((food) =>
    food.name.toLowerCase().includes(search.toLowerCase())
  );

  const todayOrders = orders.filter(
    (order) =>
      new Date(order.created_at).toLocaleDateString("en-CA") ===
      today
  );

  const todaySales = todayOrders.reduce(
    (sum, order) => sum + Number(order.amount_paid || 0),
    0
  );

  const todayBills = todayOrders.length;

  const todayOutstanding = todayOrders.reduce(
    (sum, order) => sum + Number(order.balance_due || 0),
    0
  );

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-green-800 border-t-transparent" />
          <p className="text-sm text-gray-500">
            Loading POS...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // LOGIN SCREEN
  // ==========================================

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md space-y-5 rounded-2xl bg-white p-8 shadow-sm"
        >
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-green-800 text-white">
              <Utensils size={27} />
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              YumFit Kitchen
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Sign in to access your POS system
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Email
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border p-3 outline-none focus:border-green-700"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Password
            </label>

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border p-3 outline-none focus:border-green-700"
              placeholder="Enter your password"
            />
          </div>

          {loginError && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {loginError}
            </p>
          )}

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full rounded-lg bg-green-800 p-3 font-semibold text-white hover:bg-green-900 disabled:opacity-50"
          >
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  // ==========================================
  // MAIN POS INTERFACE
  // ==========================================

  return (
    <div className="flex min-h-screen bg-gray-100 text-gray-800">

      {/* ======================================
          SIDEBAR
      ====================================== */}

      <aside className="hidden w-64 shrink-0 flex-col bg-green-950 p-5 text-white md:flex">
        <div className="mb-10 flex items-center gap-3">
          <div className="rounded-lg bg-green-800 p-2">
            <Utensils size={24} />
          </div>

          <div>
            <h1 className="font-bold">
              YumFit Kitchen
            </h1>

            <p className="text-xs text-green-300">
              POS Management System
            </p>
          </div>
        </div>

        <nav className="space-y-2">
          <button
            onClick={() => setTab("billing")}
            className={`flex w-full items-center gap-3 rounded-lg p-3 text-left ${
              tab === "billing"
                ? "bg-green-800 text-white"
                : "text-green-100 hover:bg-green-900"
            }`}
          >
            <ShoppingCart size={19} />
            Billing
          </button>

          <button
            onClick={() => setTab("sales")}
            className={`flex w-full items-center gap-3 rounded-lg p-3 text-left ${
              tab === "sales"
                ? "bg-green-800 text-white"
                : "text-green-100 hover:bg-green-900"
            }`}
          >
            <LayoutDashboard size={19} />
            Total Sales
          </button>
        </nav>

        <div className="mt-auto border-t border-green-800 pt-4">
          <p className="mb-3 truncate text-xs text-green-200">
            {user.email}
          </p>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg p-3 text-green-100 hover:bg-green-900"
          >
            <LogOut size={19} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* ======================================
          MAIN CONTENT
      ====================================== */}

      <main className="min-w-0 flex-1 p-4 md:p-8">

        {/* HEADER */}

        <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">
              {tab === "billing" ? "Billing" : "Total Sales"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {tab === "billing"
                ? "Create customer bills and manage food items."
                : "Review your sales and transaction history."}
            </p>
          </div>

          {/* Mobile navigation */}

          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={() => setTab("billing")}
              className={`rounded-lg px-3 py-2 text-sm ${
                tab === "billing"
                  ? "bg-green-800 text-white"
                  : "border bg-white"
              }`}
            >
              Billing
            </button>

            <button
              onClick={() => setTab("sales")}
              className={`rounded-lg px-3 py-2 text-sm ${
                tab === "sales"
                  ? "bg-green-800 text-white"
                  : "border bg-white"
              }`}
            >
              Sales
            </button>

            <button
              onClick={handleLogout}
              className="rounded-lg border bg-white p-2 text-gray-600"
              aria-label="Sign out"
            >
              <LogOut size={19} />
            </button>
          </div>
        </header>

        {/* ======================================
            BILLING TAB
        ====================================== */}

        {tab === "billing" ? (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

            {/* FOOD SECTION */}

            <section className="xl:col-span-2">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

                <div className="relative min-w-0 flex-1">
                  <Search
                    className="absolute left-3 top-3 text-gray-400"
                    size={18}
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search foods..."
                    className="w-full rounded-lg border bg-white py-2.5 pl-10 pr-3 outline-none focus:border-green-700"
                  />
                </div>

                <button
                  onClick={() => openFoodForm()}
                  className="flex items-center gap-2 rounded-lg bg-green-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-900"
                >
                  <Plus size={18} />
                  Add Food
                </button>
              </div>

              {/* FOOD GRID */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {filteredFoods.map((food) => (
                  <div
                    key={food.id}
                    className="rounded-xl border bg-white p-4 shadow-sm"
                  >
                    <div className="mb-4 flex items-start justify-between">

                      <div className="rounded-lg bg-green-50 p-3 text-green-800">
                        <Utensils size={22} />
                      </div>

                      <div className="flex gap-1">
                        <button
                          onClick={() => openFoodForm(food)}
                          className="rounded-md p-2 text-gray-500 hover:bg-gray-100"
                          aria-label="Edit food"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => deleteFood(food.id)}
                          className="rounded-md p-2 text-red-500 hover:bg-red-50"
                          aria-label="Delete food"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <h3 className="font-semibold">
                      {food.name}
                    </h3>

                    <p className="mt-1 font-bold text-green-800">
                      Rs. {Number(food.price).toFixed(2)}
                    </p>

                    <button
                      onClick={() => addToCart(food)}
                      disabled={!food.is_available}
                      className="mt-4 w-full rounded-lg bg-green-800 py-2 text-sm font-medium text-white hover:bg-green-900 disabled:bg-gray-300"
                    >
                      {food.is_available
                        ? "Add to Bill"
                        : "Unavailable"}
                    </button>
                  </div>
                ))}

                {filteredFoods.length === 0 && (
                  <div className="col-span-full rounded-xl border border-dashed bg-white p-10 text-center text-gray-500">
                    No food items found. Add your first food item.
                  </div>
                )}
              </div>
            </section>

            {/* ==================================
                CART
            ================================== */}

            <section className="h-fit rounded-xl border bg-white p-5 shadow-sm">

              <div className="mb-5 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold">
                  <ShoppingCart size={20} />
                  Current Bill
                </h3>

                <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
                  {itemCount} items
                </span>
              </div>

              {/* CART ITEMS */}

              <div className="min-h-40 space-y-4">

                {cart.map((item) => (
                  <div
                    key={item.food_id}
                    className="flex items-center justify-between gap-2 border-b pb-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {item.name}
                      </p>

                      <p className="text-sm text-gray-500">
                        Rs. {item.price.toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateQuantity(item.food_id, -1)
                        }
                        className="rounded-md border p-1 hover:bg-gray-100"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>

                      <span className="w-5 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() =>
                          updateQuantity(item.food_id, 1)
                        }
                        className="rounded-md border p-1 hover:bg-gray-100"
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <p className="whitespace-nowrap text-sm font-semibold">
                      Rs.{" "}
                      {(
                        item.price * item.quantity
                      ).toFixed(2)}
                    </p>
                  </div>
                ))}

                {cart.length === 0 && (
                  <p className="py-12 text-center text-sm text-gray-400">
                    No items added yet.
                  </p>
                )}
              </div>

              {/* CART TOTAL */}

              <div className="mt-5 border-t pt-4">

                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>

                  <span className="text-green-800">
                    Rs. {total.toFixed(2)}
                  </span>
                </div>

                <button
                  disabled={cart.length === 0}
                  onClick={() => setShowPayment(true)}
                  className="mt-5 w-full rounded-lg bg-green-800 py-3 font-semibold text-white hover:bg-green-900 disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  Proceed to Payment
                </button>

                <button
                  onClick={clearCart}
                  disabled={cart.length === 0}
                  className="mt-2 w-full rounded-lg border py-2.5 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                >
                  Clear Bill
                </button>
              </div>
            </section>
          </div>
        ) : (

          /* ====================================
             SALES DASHBOARD
          ==================================== */

          <section>

            {/* SALES CARDS */}

            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Today's Sales
                  </p>

                  <TrendingUp className="text-green-700" />
                </div>

                <h3 className="text-2xl font-bold">
                  Rs. {todaySales.toFixed(2)}
                </h3>

                <p className="mt-2 text-xs text-gray-400">
                  Payments received today
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Total Bills
                  </p>

                  <ReceiptIcon className="text-blue-700" />
                </div>

                <h3 className="text-2xl font-bold">
                  {todayBills}
                </h3>

                <p className="mt-2 text-xs text-gray-400">
                  Transactions today
                </p>
              </div>

              <div className="rounded-xl border bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Outstanding Balance
                  </p>

                  <Banknote className="text-red-600" />
                </div>

                <h3 className="text-2xl font-bold">
                  Rs. {todayOutstanding.toFixed(2)}
                </h3>

                <p className="mt-2 text-xs text-gray-400">
                  Remaining customer balances today
                </p>
              </div>
            </div>

            {/* SALES HISTORY */}

            <div className="overflow-hidden rounded-xl border bg-white shadow-sm">

              <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
                <div>
                  <h3 className="font-bold">
                    Recent Transactions
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Latest 100 transactions
                  </p>
                </div>

                <button
                  onClick={fetchOrders}
                  disabled={salesLoading}
                  className="text-sm font-medium text-green-800 disabled:opacity-50"
                >
                  {salesLoading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              <div className="overflow-x-auto">

                <table className="w-full text-left text-sm">

                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="p-4">Receipt</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Total</th>
                      <th className="p-4">Paid</th>
                      <th className="p-4">Balance</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id} className="border-t">

                        <td className="p-4 font-medium">
                          #{order.receipt_number}
                        </td>

                        <td className="whitespace-nowrap p-4">
                          {new Date(
                            order.created_at
                          ).toLocaleString()}
                        </td>

                        <td className="whitespace-nowrap p-4">
                          Rs.{" "}
                          {Number(order.total).toFixed(2)}
                        </td>

                        <td className="whitespace-nowrap p-4">
                          Rs.{" "}
                          {Number(
                            order.amount_paid
                          ).toFixed(2)}
                        </td>

                        <td className="whitespace-nowrap p-4">
                          Rs.{" "}
                          {Number(
                            order.balance_due ?? 0
                          ).toFixed(2)}
                        </td>

                        <td className="p-4">
                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
                              order.payment_status === "paid"
                                ? "bg-green-100 text-green-800"
                                : order.payment_status === "partial"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-red-100 text-red-800"
                            }`}
                          >
                            {order.payment_status}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {orders.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-10 text-center text-gray-400"
                        >
                          {salesLoading
                            ? "Loading transactions..."
                            : "No transactions recorded yet."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ======================================
          FOOD FORM MODAL
      ====================================== */}

      {showFoodForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">

          <form
            onSubmit={saveFood}
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-bold">
                {editingFood ? "Edit Food" : "Add New Food"}
              </h3>

              <button
                type="button"
                onClick={closeFoodForm}
                aria-label="Close"
              >
                <X size={21} />
              </button>
            </div>

            <label className="mb-2 block text-sm font-medium">
              Food Name
            </label>

            <input
              required
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              placeholder="Example: Chicken Rice"
              className="mb-4 w-full rounded-lg border p-3 outline-none focus:border-green-700"
            />

            <label className="mb-2 block text-sm font-medium">
              Price (LKR)
            </label>

            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={foodPrice}
              onChange={(e) => setFoodPrice(e.target.value)}
              placeholder="500.00"
              className="mb-6 w-full rounded-lg border p-3 outline-none focus:border-green-700"
            />

            <div className="flex gap-3">

              <button
                type="button"
                onClick={closeFoodForm}
                className="flex-1 rounded-lg border py-3"
              >
                Cancel
              </button>

              <button
                disabled={loading}
                className="flex-1 rounded-lg bg-green-800 py-3 font-semibold text-white disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save Food"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ======================================
          PAYMENT MODAL
      ====================================== */}

      {showPayment && (
        <PaymentModal
          total={total}
          onClose={() => {
            if (!paymentLoading) {
              setShowPayment(false);
            }
          }}
          onConfirm={handlePayment}
        />
      )}

      {/* ======================================
          COMPLETED RECEIPT MODAL
      ====================================== */}

      {receiptData && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/50 p-4">

          <div className="mx-auto my-6 max-w-md rounded-xl bg-white p-5 shadow-xl">

            <div className="no-print mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-green-800">
                  Payment Successful
                </h2>

                <p className="text-sm text-gray-500">
                  Receipt #{receiptData.receiptNumber}
                </p>
              </div>

              <button
                onClick={() => setReceiptData(null)}
                className="rounded-lg border p-2 hover:bg-gray-50"
                aria-label="Close receipt"
              >
                <X size={20} />
              </button>
            </div>

            {/* Receipt component */}

            <Receipt
              receiptNumber={receiptData.receiptNumber}
              items={receiptData.items}
              total={receiptData.total}
              amountPaid={receiptData.amountPaid}
              changeAmount={receiptData.changeAmount}
              balanceDue={receiptData.balanceDue}
              date={receiptData.date}
            />

            <button
              onClick={() => setReceiptData(null)}
              className="no-print mt-4 w-full rounded-lg border py-3 font-medium text-gray-700 hover:bg-gray-50"
            >
              Finish
            </button>

          </div>
        </div>
      )}

    </div>
  );
}
