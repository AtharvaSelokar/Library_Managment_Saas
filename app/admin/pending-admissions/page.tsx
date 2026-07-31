"use client";

import {
  ArrowLeft,
  CheckCircle,
  Clock,
  CreditCard,
  Search,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";

function formatDate(dateString: string) {
  if (!dateString) return "Not added";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(dateString: string) {
  if (!dateString) return "Not added";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

export default function PendingAdmissionsPage() {
  const router = useRouter();
  const { data, setData } = useLibrary();

  const [query, setQuery] = useState("");

  const pendingRows = useMemo(() => {
    return data.students
      .filter((student) => student.status === "pending")
      .map((student) => {
        const seat = data.seats.find((item) => item.id === student.seatId);

        const section = data.sections.find(
          (item) => item.id === student.sectionId
        );

        const payment =
          data.payments.find(
            (item) =>
              item.studentId === student.id && item.status === "pending"
          ) ||
          data.payments.find((item) => item.studentId === student.id) ||
          null;

        const seatLabel =
          seat && section
            ? `${getSeatPrefix(section.side)}${Number(seat.seatNumber)}`
            : "Seat not found";

        return {
          student,
          seat,
          section,
          payment,
          seatLabel,
        };
      })
      .sort((a, b) => {
        const aTime = new Date(a.payment?.paidAt || a.student.startDate).getTime();
        const bTime = new Date(b.payment?.paidAt || b.student.startDate).getTime();

        return bTime - aTime;
      });
  }, [data.students, data.seats, data.sections, data.payments]);

  const filteredRows = useMemo(() => {
    const searchValue = query.toLowerCase().trim();

    if (!searchValue) return pendingRows;

    return pendingRows.filter(({ student, section, seatLabel, payment }) => {
      return (
        student.name.toLowerCase().includes(searchValue) ||
        student.phone.includes(query) ||
        student.admissionNo.toLowerCase().includes(searchValue) ||
        student.preparingFor.toLowerCase().includes(searchValue) ||
        seatLabel.toLowerCase().includes(searchValue) ||
        section?.floor.toLowerCase().includes(searchValue) ||
        section?.side.toLowerCase().includes(searchValue) ||
        payment?.note?.toLowerCase().includes(searchValue)
      );
    });
  }, [pendingRows, query]);

  const withPaymentCount = pendingRows.filter((row) => row.payment).length;
  const withoutPaymentCount = pendingRows.filter((row) => !row.payment).length;

  function approveAdmission(studentId: string) {
    const student = data.students.find((item) => item.id === studentId);

    if (!student) return;

    const payment = data.payments.find(
      (item) => item.studentId === studentId && item.status === "pending"
    );

    const ok = confirm(
      payment
        ? "Approve this admission and mark payment as paid?"
        : "No payment screenshot found. Approve this admission anyway?"
    );

    if (!ok) return;

    setData({
      ...data,
      students: data.students.map((item) =>
        item.id === studentId
          ? {
              ...item,
              status: "active",
            }
          : item
      ),
      seats: data.seats.map((seat) =>
        seat.id === student.seatId
          ? {
              ...seat,
              status: "occupied",
              studentId: student.id,
            }
          : seat
      ),
      payments: data.payments.map((item) =>
        item.studentId === studentId && item.status === "pending"
          ? {
              ...item,
              status: "paid",
              paidAt: new Date().toISOString(),
              note: item.note
                ? `${item.note} | Admission approved by admin`
                : "Admission approved by admin",
            }
          : item
      ),
    });
  }

  function rejectAdmission(studentId: string) {
    const student = data.students.find((item) => item.id === studentId);

    if (!student) return;

    const ok = confirm(
      "Reject this admission? Seat will become available again."
    );

    if (!ok) return;

    setData({
      ...data,
      students: data.students.map((item) =>
        item.id === studentId
          ? {
              ...item,
              status: "vacated",
              notes: item.notes
                ? `${item.notes} | Admission rejected by admin`
                : "Admission rejected by admin",
            }
          : item
      ),
      seats: data.seats.map((seat) =>
        seat.id === student.seatId
          ? {
              ...seat,
              status: "available",
              studentId: undefined,
            }
          : seat
      ),
      payments: data.payments.map((item) =>
        item.studentId === studentId && item.status === "pending"
          ? {
              ...item,
              status: "failed",
              note: item.note
                ? `${item.note} | Admission rejected by admin`
                : "Admission rejected by admin",
            }
          : item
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

        <h1 className="text-2xl font-bold text-slate-900">
          Pending Admissions
        </h1>

        <p className="mt-1 text-slate-500">
          Approve or reject online booking requests
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <UserPlus className="text-blue-600" size={22} />
            <p className="mt-3 text-xs text-slate-500">Pending</p>
            <h2 className="text-2xl font-bold">{pendingRows.length}</h2>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <CreditCard className="text-green-600" size={22} />
            <p className="mt-3 text-xs text-slate-500">With Payment</p>
            <h2 className="text-2xl font-bold">{withPaymentCount}</h2>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <Clock className="text-yellow-600" size={22} />
            <p className="mt-3 text-xs text-slate-500">No Payment</p>
            <h2 className="text-2xl font-bold">{withoutPaymentCount}</h2>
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

        <div className="mt-5 space-y-3">
          {filteredRows.length === 0 ? (
            <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
              <p className="font-bold text-slate-900">
                No pending admissions
              </p>
              <p className="mt-1 text-sm text-slate-500">
                New online booking requests will appear here.
              </p>
            </div>
          ) : (
            filteredRows.map(({ student, section, seatLabel, payment }) => (
              <div
                key={student.id}
                className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
              >
                <div className="flex justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      {student.name}
                    </h3>

                    <p className="text-sm text-slate-500">{student.phone}</p>

                    <p className="mt-1 text-xs font-semibold text-slate-400">
                      Admission No: {student.admissionNo}
                    </p>
                  </div>

                  <span className="h-fit rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                    pending
                  </span>
                </div>

                <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
                  <p>
                    <b>Seat:</b> {seatLabel}
                  </p>

                  <p>
                    <b>Section:</b>{" "}
                    {section
                      ? `${section.floor} - ${section.side}`
                      : "Section not found"}
                  </p>

                  <p>
                    <b>Preparing For:</b> {student.preparingFor}
                  </p>

                  <p>
                    <b>Start Date:</b> {formatDate(student.startDate)}
                  </p>

                  <p>
                    <b>Renewal Date:</b> {formatDate(student.endDate)}
                  </p>

                  <p>
                    <b>Monthly Fee:</b> ₹
                    {payment?.amount || section?.monthlyPrice || 0}
                  </p>

                  <p>
                    <b>Payment:</b>{" "}
                    {payment
                      ? `${payment.status} (${payment.mode.toUpperCase()})`
                      : "Screenshot not uploaded yet"}
                  </p>

                  {payment?.paidAt && (
                    <p>
                      <b>Submitted:</b> {formatDateTime(payment.paidAt)}
                    </p>
                  )}

                  {payment?.note && (
                    <p className="pt-1 text-xs text-slate-500">
                      <b>Note:</b> {payment.note}
                    </p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => approveAdmission(student.id)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-green-600 py-3 font-semibold text-white"
                  >
                    <CheckCircle size={18} />
                    Approve
                  </button>

                  <button
                    onClick={() => rejectAdmission(student.id)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-red-600 py-3 font-semibold text-white"
                  >
                    <XCircle size={18} />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}