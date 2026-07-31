"use client";

import {
  ArrowLeft,
  MessageCircle,
  Phone,
  RotateCcw,
  UserX,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";

function formatDate(dateString: string) {
  if (!dateString) return "Not added";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
}

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function getDaysLeft(endDate: string) {
  if (!endDate) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);

  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function addDays(dateString: string, days: number) {
  const date = new Date(dateString);
  date.setDate(date.getDate() + days);
  return date.toISOString().split("T")[0];
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

export default function AdminStudentsPage() {
  const router = useRouter();
  const { data, setData } = useLibrary();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "expiring" | "expired">("all");

  const studentRows = useMemo(() => {
    return data.students
      .filter((student) => student.status !== "vacated")
      .map((student) => {
        const seat = data.seats.find((item) => item.id === student.seatId);
        const section = data.sections.find(
          (item) => item.id === student.sectionId
        );

        const paidPayments = data.payments
          .filter(
            (payment) =>
              payment.studentId === student.id && payment.status === "paid"
          )
          .sort(
            (a, b) =>
              new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
          );

        const lastPayment = paidPayments[0] || null;

        const seatLabel =
          seat && section
            ? `${getSeatPrefix(section.side)}${
    Number.isNaN(Number(seat.seatNumber))
      ? seat.seatNumber
      : Number(seat.seatNumber)
  }`
            : "Seat not found";

        const amount = lastPayment?.amount || section?.monthlyPrice || 0;

        return {
          student,
          seat,
          section,
          lastPayment,
          seatLabel,
          amount,
          daysLeft: getDaysLeft(student.endDate),
        };
      });
  }, [data.students, data.seats, data.sections, data.payments]);

  const filteredStudents = useMemo(() => {
    return studentRows.filter((row) => {
      const searchValue = query.toLowerCase();

      const matchesSearch =
        row.student.name.toLowerCase().includes(searchValue) ||
        row.student.phone.includes(query) ||
        row.student.admissionNo.toLowerCase().includes(searchValue) ||
        row.seatLabel.toLowerCase().includes(searchValue);

      const isExpired =
        row.daysLeft < 0 || row.student.status === "expired";

      const matchesFilter =
        filter === "all" ||
        (filter === "expiring" && row.daysLeft >= 0 && row.daysLeft <= 7) ||
        (filter === "expired" && isExpired);

      return matchesSearch && matchesFilter;
    });
  }, [studentRows, query, filter]);

  function renewStudent(studentId: string) {
    const ok = confirm("Renew membership for 30 days and mark payment paid?");
    if (!ok) return;

    const student = data.students.find((item) => item.id === studentId);
    if (!student) return;

    const section = data.sections.find(
      (item) => item.id === student.sectionId
    );

    const today = getTodayDate();
    const baseDate = getDaysLeft(student.endDate) > 0 ? student.endDate : today;
    const newEndDate = addDays(baseDate, 30);

    const paymentId = `payment-${data.payments.length + 1}`;

    setData({
      ...data,
      students: data.students.map((item) =>
        item.id === studentId
          ? {
              ...item,
              endDate: newEndDate,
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
      payments: [
        ...data.payments,
        {
          id: paymentId,
          studentId: student.id,
          amount: section?.monthlyPrice || 0,
          mode: "cash",
          status: "paid",
          paidAt: new Date().toISOString(),
          note: "Renewed by admin for 30 days",
        },
      ],
    });
  }

  function vacateStudent(studentId: string) {
    const ok = confirm("Vacate this student and make seat available?");
    if (!ok) return;

    const student = data.students.find((item) => item.id === studentId);
    if (!student) return;

    setData({
      ...data,
      students: data.students.map((item) =>
        item.id === studentId
          ? {
              ...item,
              status: "vacated",
              notes: item.notes
                ? `${item.notes} | Vacated by admin`
                : "Vacated by admin",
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
    });
  }

  function markExpiredStudents() {
    const expiredStudents = data.students.filter(
      (student) =>
        student.status === "active" && getDaysLeft(student.endDate) < 0
    );

    if (expiredStudents.length === 0) {
      alert("No active expired students found.");
      return;
    }

    const ok = confirm(
      `Mark ${expiredStudents.length} expired student(s) and their seats as expired?`
    );

    if (!ok) return;

    const expiredStudentIds = expiredStudents.map((student) => student.id);

    setData({
      ...data,
      students: data.students.map((student) =>
        expiredStudentIds.includes(student.id)
          ? {
              ...student,
              status: "expired",
            }
          : student
      ),
      seats: data.seats.map((seat) =>
        seat.studentId && expiredStudentIds.includes(seat.studentId)
          ? {
              ...seat,
              status: "expired",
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

        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Students</h1>
            <p className="mt-1 text-slate-500">Search and manage renewals</p>
          </div>

          <button
            onClick={markExpiredStudents}
            className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
          >
            Sync Expired
          </button>
        </div>

        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, phone, admission no, or seat"
          className="mt-5 w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600"
        />

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-white p-2 shadow-sm">
          <button
            onClick={() => setFilter("all")}
            className={`rounded-xl py-3 text-sm font-semibold ${
              filter === "all"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            All
          </button>

          <button
            onClick={() => setFilter("expiring")}
            className={`rounded-xl py-3 text-sm font-semibold ${
              filter === "expiring"
                ? "bg-yellow-500 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Expiring
          </button>

          <button
            onClick={() => setFilter("expired")}
            className={`rounded-xl py-3 text-sm font-semibold ${
              filter === "expired"
                ? "bg-red-600 text-white"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            Expired
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {filteredStudents.map(
            ({ student, seatLabel, section, lastPayment, amount, daysLeft }) => {
              const isExpired =
                daysLeft < 0 || student.status === "expired";

              const isExpiring = daysLeft >= 0 && daysLeft <= 7;

              const whatsappText = encodeURIComponent(
                `Hi ${student.name}, your Laxminarayan Library membership for Seat ${seatLabel} expires on ${formatDate(
                  student.endDate
                )}. Please renew your membership.`
              );

              return (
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

                    <span
                      className={`h-fit rounded-full px-3 py-1 text-xs font-semibold ${
                        isExpired
                          ? "bg-red-100 text-red-700"
                          : isExpiring
                          ? "bg-yellow-100 text-yellow-700"
                          : student.status === "pending"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-green-100 text-green-700"
                      }`}
                    >
                      {student.status === "pending"
                        ? "Pending"
                        : isExpired
                        ? `Expired ${Math.abs(daysLeft)}d`
                        : isExpiring
                        ? `${daysLeft}d left`
                        : "Active"}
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
                      <b>Last Payment:</b>{" "}
                      {lastPayment
                        ? formatDate(lastPayment.paidAt)
                        : "No paid payment yet"}
                    </p>

                    <p>
                      <b>Renewal Date:</b> {formatDate(student.endDate)}
                    </p>

                    <p>
                      <b>Amount:</b> ₹{amount}
                    </p>

                    {student.notes && (
                      <p className="text-xs text-slate-500">
                        <b>Notes:</b> {student.notes}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <a
                      href={`tel:${student.phone}`}
                      className="flex items-center justify-center gap-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white"
                    >
                      <Phone size={16} />
                      Call
                    </a>

                    <a
                      href={`https://wa.me/91${student.phone}?text=${whatsappText}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-center gap-1 rounded-xl bg-green-600 py-3 text-sm font-semibold text-white"
                    >
                      <MessageCircle size={16} />
                      WhatsApp
                    </a>

                    <button
  onClick={() => renewStudent(student.id)}
  disabled={student.status === "pending"}
  className={`flex items-center justify-center gap-1 rounded-xl py-3 text-sm font-semibold text-white ${
    student.status === "pending"
      ? "bg-slate-300"
      : "bg-slate-900"
  }`}
>
  <RotateCcw size={16} />
  Renew
</button>

                    <button
                      onClick={() => vacateStudent(student.id)}
                      className="flex items-center justify-center gap-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white"
                    >
                      <UserX size={16} />
                      Vacate
                    </button>
                  </div>
                </div>
              );
            }
          )}

          {filteredStudents.length === 0 && (
            <div className="rounded-2xl bg-white p-6 text-center text-slate-500">
              No students found
            </div>
          )}
        </div>
      </div>
    </main>
  );
}