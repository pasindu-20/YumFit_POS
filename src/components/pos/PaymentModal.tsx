
"use client";

import { useMemo, useState } from "react";
import { Banknote, X } from "lucide-react";


interface PaymentModalProps {
  total: number;
  onClose: () => void;
  onConfirm: (amount: number) => Promise<void>;
}

export default function PaymentModal({
  total,
  onClose,
  onConfirm,
}: PaymentModalProps) {
  const [amount, setAmount] = useState(String(total));
  const [loading, setLoading] = useState(false);

  const received = Number(amount);

  const validAmount =
    amount.trim() !== "" &&
    Number.isFinite(received) &&
    received > 0;

  const change = useMemo(
    () => validAmount ? Math.max(received - total, 0) : 0,
    [received, total, validAmount]
  );

  const balance = useMemo(
    () => validAmount ? Math.max(total - received, 0) : total,
    [received, total, validAmount]
  );

  async function submitPayment() {
    if (!validAmount || loading) return;

    setLoading(true);

    try {
      await onConfirm(received);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">
              Customer Payment
            </h2>
            <p className="text-sm text-gray-500">
              Enter the amount received.
            </p>
          </div>

          <button onClick={onClose} disabled={loading}>
            <X size={22} />
          </button>
        </div>

        <div className="mb-5 rounded-xl bg-green-50 p-5">
          <p className="text-sm text-green-700">
            Total Bill Amount
          </p>
          <h3 className="mt-1 text-3xl font-bold text-green-900">
            Rs. {total.toFixed(2)}
          </h3>
        </div>

        <label className="mb-2 block text-sm font-semibold">
          Amount Received (LKR)
        </label>

        <div className="relative mb-5">
          <Banknote
            size={20}
            className="absolute left-3 top-4 text-gray-400"
          />

          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-lg border py-3 pl-11 pr-3 text-lg font-semibold outline-none focus:border-green-700"
            autoFocus
          />
        </div>

        <div className="mb-5 space-y-3 rounded-xl border p-4">
          <div className="flex justify-between">
            <span className="text-sm text-gray-500">
              Change to customer
            </span>
            <strong className="text-green-700">
              Rs. {change.toFixed(2)}
            </strong>
          </div>

          <div className="flex justify-between">
            <span className="text-sm text-gray-500">
              Remaining balance
            </span>
            <strong className="text-red-600">
              Rs. {balance.toFixed(2)}
            </strong>
          </div>
        </div>

        {validAmount && received < total && (
          <p className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
            This is a partial payment. The remaining amount will be saved as outstanding.
          </p>
        )}

        {!validAmount && (
          <p className="mb-4 text-sm text-red-600">
            Enter a valid payment amount greater than zero.
          </p>
        )}

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-lg border py-3 font-medium"
          >
            Cancel
          </button>

          <button
            onClick={submitPayment}
            disabled={!validAmount || loading}
            className="flex-1 rounded-lg bg-green-800 py-3 font-semibold text-white hover:bg-green-900 disabled:opacity-50"
          >
            {loading ? "Processing..." : "Confirm Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}
