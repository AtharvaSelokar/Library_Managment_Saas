"use client";

import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle,
  Clock,
  CreditCard,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";
import type { Payment, Student } from "@/lib/types";

const TODAY_DATE = "2026-06-26";

function formatDate(dateString: string) {
  if (!dateString) return "Not added";

  const cleanDate = dateString.slice(0, 10);
  const [year, month, day] = cleanDate.split("-");

  if (!year || !month || !day) return "Invalid date";

  return `${day}-${month}-${year}`;
}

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

function getDaysLeft(endDate: string) {
  return dateToDayNumber(endDate) - dateToDayNumber(TODAY_DATE);
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

function getSeatLabel(seatNumber: string, side?: string) {
  const numberValue = Number(seatNumber);
  const displayNumber = Number.isNaN(numberValue) ? seatNumber : numberValue;

  return `${getSeatPrefix(side)}${displayNumber}`;
}

function getPaymentStatusText(payment: Payment | null) {
  if (!payment) return "No payment found";

  if (payment.status === "paid") return "Paid";
  if (payment.status === "pending") return "Pending admin approval";
  if (payment.status === "failed") return "Failed / Rejected";

  return payment.status;
}

export default function MyBookingPage() {
  const router = useRouter();
  const { data } = useLibrary();

  const [phone, setPhone] = useState("");
  const [searchedPhone, setSearchedPhone] = useState("");
  const [error, setError] = useState("");

  const studentRows = useMemo(() => {
    const normalizedPhone = searchedPhone.trim();

    if (!normalizedPhone) return [];

    return data.students
      .filter(
        (student) =>
          student.phone === normalizedPhone && student.status !== "vacated"
      )
      .map((student) => {
        const seat = data.seats.find((item) => item.id === student.seatId);

        const section = data.sections.find(
          (item) => item.id === student.sectionId
        );

        const payments = data.payments
          .filter((payment) => payment.studentId === student.id)
          .sort(
            (a, b) =>
              dateToDayNumber(b.paidAt) - dateToDayNumber(a.paidAt)
          );

        const lastPayment = payments[0] || null;

        const seatLabel =
          seat && section
            ? getSeatLabel(seat.seatNumber, section.side)
            : "Seat not found";

        return {
          student,
          seat,
          section,
          payments,
          lastPayment,
          seatLabel,
          daysLeft: getDaysLeft(student.endDate),
        };
      })
      .sort((a, b) => {
        const statusScore = (student: Student) => {
          if (student.status === "active") return 1;
          if (student.status === "pending") return 2;
          if (student.status === "expired") return 3;
          return 4;
        };

        return statusScore(a.student) - statusScore(b.student);
      });
  }, [data.students, data.seats, data.sections, data.payments, searchedPhone]);

  function searchBooking() {
    const cleanPhone = phone.trim();

    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setError("Please enter valid 10 digit mobile number.");
      setSearchedPhone("");
      return;
    }

    setError("");
    setSearchedPhone(cleanPhone);
  }

  function goToRenewalPayment(row: (typeof studentRows)[number]) {
    if (!row.section || !row.seat) {
      alert("Seat or section details not found. Please contact admin.");
      return;
    }

    const params = new URLSearchParams({
      studentId: row.student.id,
      sectionId: row.section.id,
      seatId: row.seat.id,
      price: String(row.section.monthlyPrice),
      type: "renewal",
    });

    router.push(`/payment?${params.toString()}`);
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-md p-4 pb-10">
        <button
          onClick={() => router.push("/")}
          className="mb-4 flex items-center gap-2 text-slate-600"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <h1 className="text-2xl font-bold text-slate-900">My Booking</h1>

        <p className="mt-1 text-slate-500">
          Check your seat, renewal date and payment status
        </p>

        <div className="mt-5 rounded-2xl bg-white p-4 shadow-sm">
          <label className="text-sm font-semibold text-slate-700">
            Enter Phone Number
          </label>

          <div className="mt-2 flex gap-2">
            <input
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setError("");
              }}
              placeholder="Enter registered mobile number"
              maxLength={10}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600"
            />

            <button
              onClick={searchBooking}
              className="flex items-center justify-center rounded-xl bg-blue-600 px-4 text-white"
            >
              <Search size={20} />
            </button>
          </div>

          {error && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm font-semibold text-red-700">{error}</p>
            </div>
          )}
        </div>

        {!searchedPhone && (
          <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex gap-3">
              <AlertCircle className="mt-0.5 shrink-0 text-blue-700" size={20} />

              <div>
                <h2 className="font-bold text-blue-800">How it works</h2>

                <p className="mt-1 text-sm leading-6 text-blue-700">
                  Enter the same mobile number used during booking. You can see
                  your admission number, seat, renewal date and payment history.
                </p>
              </div>
            </div>
          </div>
        )}

        {searchedPhone && studentRows.length === 0 && (
          <div className="mt-5 rounded-2xl bg-white p-6 text-center shadow-sm">
            <AlertCircle className="mx-auto text-red-600" size={42} />

            <h2 className="mt-3 font-bold text-slate-900">
              No booking found
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              No active or pending booking found for this phone number.
            </p>

            <button
              onClick={() => router.push("/seats")}
              className="mt-5 w-full rounded-xl bg-blue-600 py-3 font-semibold text-white"
            >
              Book New Seat
            </button>
          </div>
        )}

        <div className="mt-5 space-y-4">
          {studentRows.map((row) => {
            const {
              student,
              section,
              payments,
              lastPayment,
              seatLabel,
              daysLeft,
            } = row;

            const isExpired = daysLeft < 0 || student.status === "expired";
            const isExpiringSoon = daysLeft >= 0 && daysLeft <= 7;
            const isPending = student.status === "pending";
            const canRenew = !isPending;

            const whatsappText = encodeURIComponent(
              `Hi, I am ${student.name}. My Admission No. is ${student.admissionNo}. I want to ask about my library seat renewal.`
            );

            return (
              <div
                key={student.id}
                className="rounded-2xl bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <User size={18} className="text-blue-600" />

                      <h2 className="truncate text-lg font-bold text-slate-900">
                        {student.name}
                      </h2>
                    </div>

                    <p className="mt-1 text-sm text-slate-500">
                      Admission / Sr No:{" "}
                      <span className="font-bold text-slate-900">
                        {student.admissionNo}
                      </span>
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      isPending
                        ? "bg-yellow-100 text-yellow-700"
                        : isExpired
                        ? "bg-red-100 text-red-700"
                        : isExpiringSoon
                        ? "bg-orange-100 text-orange-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {isPending
                      ? "Pending"
                      : isExpired
                      ? "Expired"
                      : isExpiringSoon
                      ? `${daysLeft}d left`
                      : "Active"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <InfoTile
                    icon={<Phone size={16} />}
                    label="Phone"
                    value={student.phone}
                  />

                  <InfoTile
                    icon={<CalendarDays size={16} />}
                    label="Seat"
                    value={`Seat ${seatLabel}`}
                  />

                  <InfoTile
                    icon={<Clock size={16} />}
                    label="Start Date"
                    value={formatDate(student.startDate)}
                  />

                  <InfoTile
                    icon={<CalendarDays size={16} />}
                    label="Renewal Date"
                    value={formatDate(student.endDate)}
                  />
                </div>

                <div className="mt-4 rounded-xl bg-slate-50 p-3 text-sm">
                  <p>
                    <b>Section:</b>{" "}
                    {section
                      ? `${section.floor} - ${section.side}`
                      : "Section not found"}
                  </p>

                  <p className="mt-1">
                    <b>Preparing For:</b> {student.preparingFor}
                  </p>

                  <p className="mt-1">
                    <b>Monthly Fee:</b> ₹{section?.monthlyPrice || 0}
                  </p>

                  <p className="mt-1">
                    <b>Last Payment:</b>{" "}
                    {lastPayment
                      ? `${getPaymentStatusText(lastPayment)} · ₹${
                          lastPayment.amount
                        } · ${formatDate(lastPayment.paidAt)}`
                      : "No payment found"}
                  </p>
                </div>

                {isPending && (
                  <div className="mt-4 rounded-xl border border-yellow-200 bg-yellow-50 p-3">
                    <p className="text-sm font-semibold text-yellow-800">
                      Your booking/payment is pending. Admin will approve after
                      verification.
                    </p>
                  </div>
                )}

                {!isPending && isExpired && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">
                    <p className="text-sm font-semibold text-red-700">
                      Your subscription has expired. You can make next payment
                      and admin will approve renewal.
                    </p>
                  </div>
                )}

                {!isPending && isExpiringSoon && !isExpired && (
                  <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3">
                    <p className="text-sm font-semibold text-orange-700">
                      Your subscription is expiring soon. You can renew now.
                    </p>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => goToRenewalPayment(row)}
                    disabled={!canRenew}
                    className={`flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white ${
                      canRenew ? "bg-blue-600" : "bg-slate-300"
                    }`}
                  >
                    <RefreshCw size={16} />
                    Renew Now
                  </button>

                  <a
                    href={`https://wa.me/91${data.settings.phone || student.phone}?text=${whatsappText}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white"
                  >
                    <MessageCircle size={16} />
                    Help
                  </a>
                </div>

                <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                  <div className="mb-3 flex items-center gap-2">
                    <CreditCard size={16} className="text-slate-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Payment History
                    </h3>
                  </div>

                  {payments.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No payment history found.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {payments.map((payment) => (
                        <div
                          key={payment.id}
                          className="rounded-xl bg-white p-3 text-sm"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-bold text-slate-900">
                                ₹{payment.amount}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                {formatDate(payment.paidAt)} ·{" "}
                                {payment.mode.toUpperCase()}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${
                                payment.status === "paid"
                                  ? "bg-green-100 text-green-700"
                                  : payment.status === "pending"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {payment.status}
                            </span>
                          </div>

                          {payment.note && (
                            <p className="mt-2 text-xs leading-5 text-slate-500">
                              {payment.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => router.push("/seats")}
                  className="mt-4 w-full rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700"
                >
                  View Other Seats
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="mt-0.5 shrink-0 text-green-600" size={20} />

            <div>
              <h2 className="font-bold text-slate-900">Renewal Rule</h2>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Renewal does not create a new admission number. Your same
                Admission / Sr No. continues after every renewal.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-3">
      <div className="flex items-center gap-1.5 text-slate-500">
        {icon}
        <p className="text-[10px] font-black uppercase tracking-wide">
          {label}
        </p>
      </div>

      <p className="mt-1 wrap-break-word text-xs font-black text-slate-900">
        {value}
      </p>
    </div>
  );
}