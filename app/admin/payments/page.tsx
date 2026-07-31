"use client";

import {
  ArrowLeft,
  CheckCircle,
  Clock,
  CreditCard,
  IndianRupee,
  Search,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";
import type { Payment } from "@/lib/types";

type PaymentFilter = "all" | "pending" | "paid" | "failed";

const TODAY_DATE = "2026-06-26";
const CURRENT_MONTH_KEY = "2026-06";
const APP_NOW = "2026-06-26T00:00:00.000Z";

function dateToDayNumber(dateString: string) {
  const cleanDate = dateString.slice(0, 10);
  const [year, month, day] = cleanDate.split("-").map(Number);

  if (!year || !month || !day) return 0;

  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;

  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function dayNumberToDate(dayNumber: number) {
  let l = dayNumber + 68569;
  const n = Math.floor((4 * l) / 146097);

  l = l - Math.floor((146097 * n + 3) / 4);

  const i = Math.floor((4000 * (l + 1)) / 1461001);

  l = l - Math.floor((1461 * i) / 4) + 31;

  const j = Math.floor((80 * l) / 2447);
  const day = l - Math.floor((2447 * j) / 80);

  l = Math.floor(j / 11);

  const month = j + 2 - 12 * l;
  const year = 100 * (n - 49) + i + l;

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(
    2,
    "0"
  )}`;
}

function addDays(dateString: string, days: number) {
  return dayNumberToDate(dateToDayNumber(dateString) + days);
}

function formatDateTime(dateString: string) {
  if (!dateString) return "Not added";

  const cleanDate = dateString.slice(0, 10);
  const [year, month, day] = cleanDate.split("-");

  if (!year || !month || !day) return "Invalid date";

  const timePart = dateString.includes("T")
    ? dateString.slice(11, 16)
    : "00:00";

  return `${day}-${month}-${year} ${timePart}`;
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

function getSeatLabel(seatNumber: string, side?: string) {
  const numberValue = Number(seatNumber);
  const displayNumber = Number.isNaN(numberValue) ? seatNumber : numberValue;

  return `${getSeatPrefix(side)}${displayNumber}`;
}

function isRenewalPayment(payment: Payment) {
  const note = payment.note?.toLowerCase() || "";

  return note.includes("renewal") || note.includes("renewed");
}

function getPaymentType(payment: Payment) {
  return isRenewalPayment(payment) ? "Renewal" : "Admission";
}

function getPaymentTypeClass(payment: Payment) {
  return isRenewalPayment(payment)
    ? "bg-blue-100 text-blue-700"
    : "bg-purple-100 text-purple-700";
}

function appendNote(oldNote: string | undefined, newNote: string) {
  return oldNote ? `${oldNote} | ${newNote}` : newNote;
}

export default function AdminPaymentsPage() {
  const router = useRouter();
  const { data, setData } = useLibrary();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<PaymentFilter>("all");

  const paymentRows = useMemo(() => {
    return data.payments
      .map((payment) => {
        const student = data.students.find(
          (item) => item.id === payment.studentId
        );

        const seat = student
          ? data.seats.find((item) => item.id === student.seatId) || null
          : null;

        const section = student
          ? data.sections.find((item) => item.id === student.sectionId) || null
          : null;

        const seatLabel =
          seat && section
            ? getSeatLabel(seat.seatNumber, section.side)
            : "Seat not found";

        return {
          payment,
          student,
          seat,
          section,
          seatLabel,
        };
      })
      .sort((a, b) => {
        const dayDiff =
          dateToDayNumber(b.payment.paidAt) -
          dateToDayNumber(a.payment.paidAt);

        if (dayDiff !== 0) return dayDiff;

        const aId = Number(a.payment.id.replace("payment-", "")) || 0;
        const bId = Number(b.payment.id.replace("payment-", "")) || 0;

        return bId - aId;
      });
  }, [data.payments, data.students, data.seats, data.sections]);

  const filteredPayments = useMemo(() => {
    const searchValue = query.toLowerCase().trim();

    return paymentRows.filter((row) => {
      const matchesFilter =
        filter === "all" || row.payment.status === filter;

      const matchesSearch =
        !searchValue ||
        Boolean(row.student?.name.toLowerCase().includes(searchValue)) ||
        Boolean(row.student?.phone.includes(query)) ||
        Boolean(row.student?.admissionNo.toLowerCase().includes(searchValue)) ||
        row.seatLabel.toLowerCase().includes(searchValue) ||
        row.payment.mode.toLowerCase().includes(searchValue) ||
        Boolean(row.payment.note?.toLowerCase().includes(searchValue)) ||
        getPaymentType(row.payment).toLowerCase().includes(searchValue);

      return matchesFilter && matchesSearch;
    });
  }, [paymentRows, query, filter]);

  const pendingPayments = data.payments.filter(
    (payment) => payment.status === "pending"
  );

  const paidPayments = data.payments.filter(
    (payment) => payment.status === "paid"
  );

  const pendingRenewals = pendingPayments.filter(isRenewalPayment);

  const todayCollection = paidPayments
    .filter((payment) => payment.paidAt.slice(0, 10) === TODAY_DATE)
    .reduce((total, payment) => total + payment.amount, 0);

  const monthlyCollection = paidPayments
    .filter((payment) => payment.paidAt.slice(0, 7) === CURRENT_MONTH_KEY)
    .reduce((total, payment) => total + payment.amount, 0);

  const totalCollection = paidPayments.reduce(
    (total, payment) => total + payment.amount,
    0
  );

  function approvePayment(paymentId: string) {
    const payment = data.payments.find((item) => item.id === paymentId);
    if (!payment) return;

    const student = data.students.find(
      (item) => item.id === payment.studentId
    );

    if (!student) {
      alert("Student not found for this payment.");
      return;
    }

    const isRenewal = isRenewalPayment(payment);

    const ok = confirm(
      isRenewal
        ? "Approve this renewal payment and extend membership by 30 days?"
        : "Approve this admission payment and confirm the seat?"
    );

    if (!ok) return;

    const baseDate =
      isRenewal && dateToDayNumber(student.endDate) > dateToDayNumber(TODAY_DATE)
        ? student.endDate
        : TODAY_DATE;

    const renewedEndDate = addDays(baseDate, 30);

    setData({
      ...data,

      payments: data.payments.map((item) =>
        item.id === paymentId
          ? {
              ...item,
              status: "paid",
              paidAt: APP_NOW,
              note: appendNote(
                item.note,
                isRenewal
                  ? "Renewal verified by admin"
                  : "Admission payment verified by admin"
              ),
            }
          : item
      ),

      students: data.students.map((item) => {
        if (item.id !== payment.studentId) return item;

        if (isRenewal) {
          return {
            ...item,
            endDate: renewedEndDate,
            status: "active",
          };
        }

        return {
          ...item,
          status: "active",
        };
      }),

      seats: data.seats.map((seat) =>
        seat.id === student.seatId
          ? {
              ...seat,
              status: "occupied",
              studentId: student.id,
            }
          : seat
      ),
    });
  }

  function rejectPayment(paymentId: string) {
    const payment = data.payments.find((item) => item.id === paymentId);
    if (!payment) return;

    const student = data.students.find(
      (item) => item.id === payment.studentId
    );

    if (!student) {
      alert("Student not found for this payment.");
      return;
    }

    const isRenewal = isRenewalPayment(payment);

    const ok = confirm(
      isRenewal
        ? "Reject this renewal payment? Student seat will not be cancelled."
        : "Reject this admission payment? Student booking will be cancelled and seat will become available."
    );

    if (!ok) return;

    setData({
      ...data,

      payments: data.payments.map((item) =>
        item.id === paymentId
          ? {
              ...item,
              status: "failed",
              note: appendNote(
                item.note,
                isRenewal
                  ? "Renewal payment rejected by admin"
                  : "Admission payment rejected by admin"
              ),
            }
          : item
      ),

      students: isRenewal
        ? data.students
        : data.students.map((item) =>
            item.id === payment.studentId
              ? {
                  ...item,
                  status: "vacated",
                  notes: item.notes
                    ? `${item.notes} | Admission payment rejected`
                    : "Admission payment rejected",
                }
              : item
          ),

      seats: isRenewal
        ? data.seats
        : data.seats.map((seat) =>
            seat.id === student.seatId
              ? {
                  ...seat,
                  status: "available",
                  studentId: undefined,
                }
              : seat
          ),
    });
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-md p-4 pb-10">
        <button
          onClick={() => router.push("/admin")}
          className="mb-4 flex items-center gap-2 text-slate-600"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <h1 className="text-2xl font-bold text-slate-900">Payments</h1>

        <p className="mt-1 text-slate-500">
          Collection, renewal approval and payment verification
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <IndianRupee className="text-green-600" size={24} />
            <p className="mt-3 text-sm text-slate-500">Today Collection</p>
            <h2 className="text-2xl font-bold">₹{todayCollection}</h2>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <CreditCard className="text-blue-600" size={24} />
            <p className="mt-3 text-sm text-slate-500">Monthly Collection</p>
            <h2 className="text-2xl font-bold">₹{monthlyCollection}</h2>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <Clock className="text-yellow-600" size={24} />
            <p className="mt-3 text-sm text-slate-500">Pending Verification</p>
            <h2 className="text-3xl font-bold">{pendingPayments.length}</h2>
            <p className="mt-1 text-xs text-slate-400">
              Renewals: {pendingRenewals.length}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <CheckCircle className="text-emerald-600" size={24} />
            <p className="mt-3 text-sm text-slate-500">Total Collection</p>
            <h2 className="text-2xl font-bold">₹{totalCollection}</h2>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <Search size={18} className="text-slate-400" />

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, phone, admission no, seat"
            className="w-full text-sm outline-none"
          />
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2 rounded-2xl bg-white p-2 shadow-sm">
          {[
            { key: "all", label: "All" },
            { key: "pending", label: "Pending" },
            { key: "paid", label: "Paid" },
            { key: "failed", label: "Failed" },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key as PaymentFilter)}
              className={`rounded-xl py-3 text-xs font-bold ${
                filter === item.key
                  ? item.key === "pending"
                    ? "bg-yellow-500 text-white"
                    : item.key === "paid"
                    ? "bg-green-600 text-white"
                    : item.key === "failed"
                    ? "bg-red-600 text-white"
                    : "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <h2 className="mt-6 text-xl font-bold text-slate-900">
          Payment History
        </h2>

        <div className="mt-3 space-y-3">
          {filteredPayments.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center text-slate-500">
              No payments found
            </div>
          ) : (
            filteredPayments.map(({ payment, student, section, seatLabel }) => (
              <div
                key={payment.id}
                className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
              >
                <div className="flex justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {student?.name || "Student not found"}
                    </h3>

                    <p className="text-sm text-slate-500">
                      {student?.phone || "No phone"}
                    </p>

                    {student?.admissionNo && (
                      <p className="mt-1 text-xs font-semibold text-slate-400">
                        Admission No: {student.admissionNo}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getPaymentTypeClass(
                        payment
                      )}`}
                    >
                      {getPaymentType(payment)}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        payment.status === "pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : payment.status === "paid"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {payment.status}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
                  <p>
                    <b>Amount:</b> ₹{payment.amount}
                  </p>

                  <p>
                    <b>Mode:</b> {payment.mode.toUpperCase()}
                  </p>

                  <p>
                    <b>Date:</b> {formatDateTime(payment.paidAt)}
                  </p>

                  <p>
                    <b>Payment Type:</b> {getPaymentType(payment)}
                  </p>

                  <p>
                    <b>Seat:</b> {seatLabel}
                  </p>

                  <p>
                    <b>Section:</b>{" "}
                    {section
                      ? `${section.floor} - ${section.side}`
                      : "Section not found"}
                  </p>

                  {student && isRenewalPayment(payment) && (
                    <p>
                      <b>Current Renewal Date:</b> {formatDateTime(student.endDate)}
                    </p>
                  )}

                  {payment.note && (
                    <p className="pt-1 text-xs text-slate-500">
                      <b>Note:</b> {payment.note}
                    </p>
                  )}
                </div>

                {payment.status === "pending" && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => approvePayment(payment.id)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 font-semibold text-white"
                    >
                      <CheckCircle size={18} />
                      Approve
                    </button>

                    <button
                      onClick={() => rejectPayment(payment.id)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-semibold text-white"
                    >
                      <XCircle size={18} />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}