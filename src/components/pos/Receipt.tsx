
"use client";

import type { CartItem } from "@/types/pos";
import { Printer } from "lucide-react";

interface ReceiptProps {
  receiptNumber: number | string;
  items: CartItem[];
  total: number;
  amountPaid: number;
  changeAmount: number;
  balanceDue: number;
  date?: string;
}

export default function Receipt({
  receiptNumber,
  items,
  total,
  amountPaid,
  changeAmount,
  balanceDue,
  date,
}: ReceiptProps) {
  const receiptDate = date
    ? new Date(date)
    : new Date();

  function printReceipt() {
    window.print();
  }

  return (
    <div className="receipt-wrapper">
      <div className="no-print mb-4 flex justify-end">
        <button
          onClick={printReceipt}
          className="flex items-center gap-2 rounded-lg bg-green-800 px-5 py-3 font-semibold text-white hover:bg-green-900"
        >
          <Printer size={18} />
          Print Receipt
        </button>
      </div>

      <div className="receipt-print mx-auto w-full max-w-[320px] bg-white p-4 text-black">

        {/* Business logo */}
        <div className="mb-2 flex justify-center">
          <img
            src="/logo.webp"
            alt="YumFit Kitchen"
            className="h-auto w-[190px] object-contain"
          />
        </div>

        {/* Contact information */}
        <div className="text-center text-xs leading-5">
          <p>Tel: 0707055212</p>
          <p>kitchenyumfit@gmail.com</p>
        </div>

        <div className="my-3 border-t border-dashed border-black" />

        {/* Receipt information */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between">
            <span>Receipt No:</span>
            <strong>#{receiptNumber}</strong>
          </div>

          <div className="flex justify-between">
            <span>Date:</span>
            <span>
              {receiptDate.toLocaleDateString("en-GB")}
            </span>
          </div>

          <div className="flex justify-between">
            <span>Time:</span>
            <span>
              {receiptDate.toLocaleTimeString("en-GB")}
            </span>
          </div>
        </div>

        <div className="my-3 border-t border-dashed border-black" />

        {/* Items */}
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-black">
              <th className="py-2 text-left">Item</th>
              <th className="py-2 text-center">Qty</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item) => (
              <tr key={item.food_id}>
                <td className="py-2 pr-1">
                  {item.name}
                  <div className="text-[10px]">
                    Rs. {item.price.toFixed(2)} each
                  </div>
                </td>

                <td className="py-2 text-center">
                  {item.quantity}
                </td>

                <td className="py-2 text-right whitespace-nowrap">
                  Rs. {(item.price * item.quantity).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="my-3 border-t border-dashed border-black" />

        {/* Payment details */}
        <div className="space-y-2 text-xs">
          <div className="flex justify-between font-bold text-sm">
            <span>Total</span>
            <span>Rs. {total.toFixed(2)}</span>
          </div>

          <div className="flex justify-between">
            <span>Amount Paid</span>
            <span>Rs. {amountPaid.toFixed(2)}</span>
          </div>

          {changeAmount > 0 && (
            <div className="flex justify-between font-bold">
              <span>Change</span>
              <span>Rs. {changeAmount.toFixed(2)}</span>
            </div>
          )}

          {balanceDue > 0 && (
            <div className="flex justify-between font-bold">
              <span>Balance Due</span>
              <span>Rs. {balanceDue.toFixed(2)}</span>
            </div>
          )}
        </div>

        <div className="my-4 border-t border-dashed border-black" />

        {/* Website QR */}
        <div className="flex flex-col items-center">
          <p className="mb-2 text-xs font-semibold">
            Visit Our Website
          </p>

          <img
            src="/qr.webp"
            alt="YumFit Kitchen website QR code"
            className="h-[115px] w-[115px] object-contain"
          />

          <p className="mt-2 text-[10px]">
            Scan to visit our website
          </p>
        </div>

        <div className="my-4 border-t border-dashed border-black" />

        {/* Footer */}
        <div className="text-center text-xs">
          <p className="font-bold">
            Thank You for Visiting!
          </p>
          <p className="mt-1">
            We appreciate your support.
          </p>
        </div>

      </div>
    </div>
  );
}
