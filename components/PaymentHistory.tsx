import { Payment } from "@/lib/types";
import { formatDate } from "@/lib/dateUtils";
import StatusBadge from "./StatusBadge";

type PaymentHistoryProps = {
  payments: Payment[];
};

export default function PaymentHistory({ payments }: PaymentHistoryProps) {
  if (payments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
        No payment history found.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <div className="grid grid-cols-5 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
        <div>Date</div>
        <div>Amount</div>
        <div>Mode</div>
        <div>Status</div>
        <div>Notes</div>
      </div>

      {payments.map((payment) => (
        <div
          key={payment.id}
          className="grid grid-cols-5 border-t border-slate-100 px-4 py-3 text-sm text-slate-700"
        >
          <div>{formatDate(payment.date)}</div>
          <div>₹{payment.amount}</div>
          <div className="uppercase">{payment.mode}</div>
          <div>
            <StatusBadge status={payment.status} />
          </div>
          <div className="text-slate-500">{payment.notes || "-"}</div>
        </div>
      ))}
    </div>
  );
}