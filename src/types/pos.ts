
export interface Food {
  id: string;
  name: string;
  price: number;
  category_id: string | null;
  is_available: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface CartItem {
  food_id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  receipt_number: number;
  subtotal: number;
  total: number;
  amount_paid: number;
  change_amount: number;
  balance_due: number;
  payment_status: "pending" | "partial" | "paid";
  created_at: string;
}
