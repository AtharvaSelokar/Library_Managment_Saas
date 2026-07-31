"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CreditCard,
  MoveRight,
  NotebookPen,
  Phone,
  RefreshCw,
  User,
  X,
} from "lucide-react";
import { useLibrary } from "@/lib/store";
import type {
  Floor,
  Payment,
  Seat,
  SeatStatus,
  Section,
  Student,
} from "@/lib/types";

const TODAY_DATE = "2026-06-26";
const CURRENT_YEAR = "2026";
const APP_NOW = "2026-06-26T00:00:00.000Z";

const FLOOR_TABS: { label: string; value: Floor }[] = [
  { label: "1st Floor", value: "First Floor" },
  { label: "2nd Floor", value: "Second Floor" },
  { label: "3rd Floor", value: "Third Floor" },
];

const SIDE_TABS: { label: string; value: Section["side"] }[] = [
  { label: "Right Side", value: "Right Side" },
  { label: "Left Side", value: "Left Side" },
];

type ManualAdmissionForm = {
  admissionNo: string;
  name: string;
  phone: string;
  preparingFor: string;
  startDate: string;
  amount: string;
  paymentMode: Payment["mode"];
  paymentStatus: "paid" | "pending";
  notes: string;
};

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

function formatDate(dateString: string) {
  if (!dateString) return "Not added";

  const cleanDate = dateString.slice(0, 10);
  const [year, month, day] = cleanDate.split("-");

  if (!year || !month || !day) return "Invalid date";

  return `${day}-${month}-${year}`;
}

function getDaysLeft(endDate: string) {
  return dateToDayNumber(endDate) - dateToDayNumber(TODAY_DATE);
}

function getRenewalStatus(endDate: string) {
  const daysLeft = getDaysLeft(endDate);

  if (daysLeft < 0) return "Expired";
  if (daysLeft <= 2) return "Expiring Soon";

  return "Active";
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

function getSeatLabel(seat: Seat, section?: Section | null) {
  const numberValue = Number(seat.seatNumber);
  const displayNumber = Number.isNaN(numberValue)
    ? seat.seatNumber
    : numberValue;

  return `${getSeatPrefix(section?.side)}${displayNumber}`;
}

function getSeatsPerRow(section: Section | null) {
  if (!section) return 6;
  return section.side === "Right Side" ? 6 : 4;
}

function getSeatsPerTable(section: Section | null) {
  return getSeatsPerRow(section) * 2;
}

function generateStudentId(students: Student[]) {
  const maxNumber = students.reduce((max, student) => {
    const match = student.id?.match(/student-(\d+)/);
    const number = match ? Number(match[1]) : 0;

    return number > max ? number : max;
  }, 0);

  return `student-${maxNumber + 1}`;
}

function generatePaymentId(payments: Payment[]) {
  const maxNumber = payments.reduce((max, payment) => {
    const match = payment.id?.match(/payment-(\d+)/);
    const number = match ? Number(match[1]) : 0;

    return number > max ? number : max;
  }, 0);

  return `payment-${maxNumber + 1}`;
}

function getNextAdmissionNo(students: Student[]) {
  const maxNumber = students.reduce((max, student) => {
    const match = student.admissionNo?.match(/LN-\d{4}-(\d+)/);
    const number = match ? Number(match[1]) : 0;

    return number > max ? number : max;
  }, 0);

  return `LN-${CURRENT_YEAR}-${String(maxNumber + 1).padStart(4, "0")}`;
}

export default function AdminSeatsPage() {
  const { data, setData } = useLibrary();

  const [activeFloor, setActiveFloor] = useState<Floor>("First Floor");
  const [activeSide, setActiveSide] = useState<Section["side"]>("Right Side");

  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [transferSeatId, setTransferSeatId] = useState("");

  const [admissionForm, setAdmissionForm] = useState<ManualAdmissionForm>({
    admissionNo: "",
    name: "",
    phone: "",
    preparingFor: "UPSC",
    startDate: TODAY_DATE,
    amount: "0",
    paymentMode: "cash",
    paymentStatus: "paid",
    notes: "",
  });

  const activeSection = data.sections.find(
    (section) => section.floor === activeFloor && section.side === activeSide
  );

  const sectionSeats = useMemo(() => {
    if (!activeSection) return [];

    return data.seats
      .filter((seat) => seat.sectionId === activeSection.id)
      .sort((a, b) => Number(a.seatNumber) - Number(b.seatNumber));
  }, [data.seats, activeSection]);

  const selectedSeat = selectedSeatId
    ? data.seats.find((seat) => seat.id === selectedSeatId) || null
    : null;

  const selectedSeatSection = selectedSeat
    ? data.sections.find((section) => section.id === selectedSeat.sectionId) ||
      null
    : null;

  const selectedStudent = selectedSeat
    ? data.students.find(
        (student) =>
          student.seatId === selectedSeat.id && student.status !== "vacated"
      ) || null
    : null;

  const selectedPayments = selectedStudent
    ? data.payments
        .filter((payment) => payment.studentId === selectedStudent.id)
        .sort(
          (a, b) =>
            dateToDayNumber(b.paidAt) - dateToDayNumber(a.paidAt)
        )
    : [];

  const availableSeatsForTransfer = data.seats.filter(
    (seat) => seat.status === "available" && seat.id !== selectedSeat?.id
  );

  const stats = useMemo(() => {
    return {
      total: data.seats.length,
      available: data.seats.filter((seat) => seat.status === "available").length,
      occupied: data.seats.filter((seat) => seat.status === "occupied").length,
      expired: data.seats.filter((seat) => seat.status === "expired").length,
      pending: data.seats.filter((seat) => seat.status === "pending").length,
    };
  }, [data.seats]);

  function resetAdmissionForm(section?: Section | null) {
    setAdmissionForm({
      admissionNo: getNextAdmissionNo(data.students),
      name: "",
      phone: "",
      preparingFor: "UPSC",
      startDate: TODAY_DATE,
      amount: String(section?.monthlyPrice || 0),
      paymentMode: "cash",
      paymentStatus: "paid",
      notes: "",
    });
  }

  function openSeat(seat: Seat) {
    const student = data.students.find(
      (item) => item.seatId === seat.id && item.status !== "vacated"
    );

    const section = data.sections.find((item) => item.id === seat.sectionId);

    setSelectedSeatId(seat.id);
    setNotesDraft(student?.notes || "");
    setTransferSeatId("");
    resetAdmissionForm(section);
  }

  function closeSeatModal() {
    setSelectedSeatId(null);
    setNotesDraft("");
    setTransferSeatId("");
  }

  function getSectionName(sectionId: string) {
    const section = data.sections.find((item) => item.id === sectionId);

    if (!section) return "-";

    return `${section.floor} - ${section.side}`;
  }

  function getSeatNo(seatId: string) {
    const seat = data.seats.find((item) => item.id === seatId);
    if (!seat) return "-";

    const section = data.sections.find((item) => item.id === seat.sectionId);

    return getSeatLabel(seat, section);
  }

  function updateAdmissionForm<Field extends keyof ManualAdmissionForm>(
    field: Field,
    value: ManualAdmissionForm[Field]
  ) {
    setAdmissionForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function adminBookSeat() {
    if (!selectedSeat || !selectedSeatSection) return;

    if (selectedSeat.status !== "available") {
      window.alert("This seat is not available. Make it available first.");
      return;
    }

    const name = admissionForm.name.trim();
    const phone = admissionForm.phone.trim();

    if (!name) {
      window.alert("Please enter student name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      window.alert("Please enter valid 10 digit mobile number.");
      return;
    }

    const existingStudent = data.students.find(
      (student) =>
        student.phone === phone &&
        student.status !== "vacated"
    );

    if (existingStudent) {
      window.alert(
        "This phone number already has a booking. Use renewal from My Booking instead."
      );
      return;
    }

    const studentId = generateStudentId(data.students);
    const paymentId = generatePaymentId(data.payments);
    const amount = Number(admissionForm.amount) || selectedSeatSection.monthlyPrice;

    const studentStatus: Student["status"] =
      admissionForm.paymentStatus === "paid" ? "active" : "pending";

    const seatStatus: SeatStatus =
      admissionForm.paymentStatus === "paid" ? "occupied" : "pending";

    const newStudent: Student = {
      id: studentId,
      admissionNo:
        admissionForm.admissionNo.trim() || getNextAdmissionNo(data.students),
      name,
      phone,
      preparingFor: admissionForm.preparingFor,
      seatId: selectedSeat.id,
      sectionId: selectedSeat.sectionId,
      startDate: admissionForm.startDate,
      endDate: addDays(admissionForm.startDate, 30),
      status: studentStatus,
      notes: admissionForm.notes.trim() || "Manual admission by admin.",
    };

    const newPayment: Payment = {
      id: paymentId,
      studentId,
      amount,
      mode: admissionForm.paymentMode,
      status: admissionForm.paymentStatus,
      paidAt: APP_NOW,
      note:
        admissionForm.paymentStatus === "paid"
          ? "Admission payment collected during manual admission."
          : "Admission payment pending from manual admission.",
    };

    setData({
      ...data,
      seats: data.seats.map((seat) =>
        seat.id === selectedSeat.id
          ? {
              ...seat,
              status: seatStatus,
              studentId,
            }
          : seat
      ),
      students: [newStudent, ...data.students],
      payments: [newPayment, ...data.payments],
    });

    setSelectedSeatId(selectedSeat.id);
    setNotesDraft(newStudent.notes || "");
  }

  function saveNotes() {
    if (!selectedStudent) return;

    setData({
      ...data,
      students: data.students.map((student) =>
        student.id === selectedStudent.id
          ? {
              ...student,
              notes: notesDraft,
            }
          : student
      ),
    });
  }

  function renewStudent() {
    if (!selectedStudent || !selectedSeat || !selectedSeatSection) return;

    const ok = window.confirm("Renew this student for 30 days?");
    if (!ok) return;

    const baseDate =
      getDaysLeft(selectedStudent.endDate) > 0
        ? selectedStudent.endDate
        : TODAY_DATE;

    const newEndDate = addDays(baseDate, 30);
    const paymentId = generatePaymentId(data.payments);

    const newPayment: Payment = {
      id: paymentId,
      studentId: selectedStudent.id,
      amount: selectedSeatSection.monthlyPrice,
      mode: "cash",
      status: "paid",
      paidAt: APP_NOW,
      note: "Renewed by admin for 30 days.",
    };

    setData({
      ...data,
      seats: data.seats.map((seat) =>
        seat.id === selectedSeat.id
          ? {
              ...seat,
              status: "occupied",
              studentId: selectedStudent.id,
            }
          : seat
      ),
      students: data.students.map((student) =>
        student.id === selectedStudent.id
          ? {
              ...student,
              endDate: newEndDate,
              status: "active",
            }
          : student
      ),
      payments: [newPayment, ...data.payments],
    });
  }

  function transferStudent() {
    if (!selectedStudent || !selectedSeat || !transferSeatId) return;

    const newSeat = data.seats.find((seat) => seat.id === transferSeatId);

    if (!newSeat) return;

    const oldSeatLabel = getSeatNo(selectedSeat.id);
    const newSeatLabel = getSeatNo(newSeat.id);

    setData({
      ...data,
      seats: data.seats.map((seat) => {
        if (seat.id === selectedSeat.id) {
          return {
            ...seat,
            status: "available",
            studentId: undefined,
          };
        }

        if (seat.id === newSeat.id) {
          return {
            ...seat,
            status:
              selectedStudent.status === "expired"
                ? "expired"
                : selectedStudent.status === "pending"
                ? "pending"
                : "occupied",
            studentId: selectedStudent.id,
          };
        }

        return seat;
      }),
      students: data.students.map((student) =>
        student.id === selectedStudent.id
          ? {
              ...student,
              seatId: newSeat.id,
              sectionId: newSeat.sectionId,
              notes: student.notes
                ? `${student.notes}\nTransferred from ${oldSeatLabel} to ${newSeatLabel}.`
                : `Transferred from ${oldSeatLabel} to ${newSeatLabel}.`,
            }
          : student
      ),
    });

    setSelectedSeatId(newSeat.id);
    setTransferSeatId("");
  }

  function makeSeatAvailable() {
    if (!selectedSeat) return;

    const confirmAction = window.confirm(
      "Make this seat available? If a student is linked, student will be marked as vacated."
    );

    if (!confirmAction) return;

    setData({
      ...data,
      seats: data.seats.map((seat) =>
        seat.id === selectedSeat.id
          ? {
              ...seat,
              status: "available",
              studentId: undefined,
            }
          : seat
      ),
      students: data.students.map((student) =>
        student.seatId === selectedSeat.id && student.status !== "vacated"
          ? {
              ...student,
              status: "vacated",
              notes: student.notes
                ? `${student.notes}\nSeat made available on ${formatDate(
                    TODAY_DATE
                  )}.`
                : `Seat made available on ${formatDate(TODAY_DATE)}.`,
            }
          : student
      ),
      payments: data.payments.map((payment) =>
        selectedStudent &&
        payment.studentId === selectedStudent.id &&
        payment.status === "pending"
          ? {
              ...payment,
              status: "failed",
              note: payment.note
                ? `${payment.note} | Seat made available by admin`
                : "Seat made available by admin",
            }
          : payment
      ),
    });

    closeSeatModal();
  }

  function getSeatClass(seat: Seat) {
    if (selectedSeatId === seat.id) {
      return "border-blue-600 bg-blue-600 text-white shadow-sm";
    }

    if (seat.status === "available") {
      return "border-green-500 bg-green-50 text-green-700";
    }

    if (seat.status === "occupied") {
      return "border-slate-300 bg-slate-300 text-slate-600";
    }

    if (seat.status === "expired") {
      return "border-red-400 bg-red-100 text-red-700";
    }

    if (seat.status === "pending") {
      return "border-yellow-400 bg-yellow-100 text-yellow-800";
    }

    return "border-slate-300 bg-white text-slate-700";
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-8 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div>
              <p className="text-sm font-black leading-tight">Admin Seats</p>
              <p className="text-[11px] font-semibold text-slate-500">
                Booking, renewal and seat control
              </p>
            </div>
          </div>

          <Link
            href="/admin/students"
            className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
          >
            Students
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-md px-4 pt-4">
        <div className="rounded-2xl bg-slate-900 p-4 text-white">
          <p className="text-xs font-semibold text-slate-400">Seat Overview</p>
          <h1 className="mt-1 text-xl font-black">
            {data.settings.name || "Laxminarayan Library"}
          </h1>

          <div className="mt-4 grid grid-cols-5 gap-2">
            <StatCard label="Total" value={stats.total} />
            <StatCard label="Free" value={stats.available} />
            <StatCard label="Occ." value={stats.occupied} />
            <StatCard label="Exp." value={stats.expired} />
            <StatCard label="Pend." value={stats.pending} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-md px-4 pt-4">
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-2 shadow-sm">
          {FLOOR_TABS.map((floor) => (
            <button
              key={floor.value}
              onClick={() => {
                setActiveFloor(floor.value);
                setActiveSide("Right Side");
                closeSeatModal();
              }}
              className={`rounded-xl py-3 text-sm font-bold ${
                activeFloor === floor.value
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {floor.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-md px-4 pt-3">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-2 shadow-sm">
          {SIDE_TABS.map((side) => (
            <button
              key={side.value}
              onClick={() => {
                setActiveSide(side.value);
                closeSeatModal();
              }}
              className={`rounded-xl py-3 text-sm font-bold ${
                activeSide === side.value
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {side.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-md px-4 pt-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          {activeSection && (
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black">
                  {activeSection.floor} - {activeSection.side}
                </h2>

                <p className="mt-1 text-sm font-semibold text-slate-500">
                  {Math.ceil(
                    sectionSeats.length / getSeatsPerTable(activeSection)
                  )}{" "}
                  Tables · {activeSection.amenities.join(" · ")}
                </p>
              </div>

              <div className="text-right">
                <p className="text-xl font-black">
                  ₹{activeSection.monthlyPrice}
                </p>
                <p className="text-xs font-medium text-slate-500">per month</p>
              </div>
            </div>
          )}

          <SeatLegend />

          <div className="mt-6 space-y-4">
            {activeSection &&
              Array.from(
                {
                  length: Math.ceil(
                    sectionSeats.length / getSeatsPerTable(activeSection)
                  ),
                },
                (_, tableIndex) => {
                  const seatsPerRow = getSeatsPerRow(activeSection);
                  const seatsPerTable = getSeatsPerTable(activeSection);

                  const tableSeats = sectionSeats.slice(
                    tableIndex * seatsPerTable,
                    tableIndex * seatsPerTable + seatsPerTable
                  );

                  const topSeats = tableSeats.slice(0, seatsPerRow);
                  const bottomSeats = tableSeats.slice(
                    seatsPerRow,
                    seatsPerTable
                  );

                  return (
                    <div
                      key={tableIndex}
                      className="rounded-2xl bg-slate-50 p-3"
                    >
                      <SeatRow
                        seats={topSeats}
                        columns={seatsPerRow}
                        getSeatClass={getSeatClass}
                        getSeatDisplayNo={(seat) =>
                          getSeatLabel(seat, activeSection)
                        }
                        onSeatClick={openSeat}
                      />

                      <div className="my-3 h-4 rounded-full bg-slate-300 shadow-inner" />

                      <SeatRow
                        seats={bottomSeats}
                        columns={seatsPerRow}
                        getSeatClass={getSeatClass}
                        getSeatDisplayNo={(seat) =>
                          getSeatLabel(seat, activeSection)
                        }
                        onSeatClick={openSeat}
                      />
                    </div>
                  );
                }
              )}
          </div>
        </div>
      </section>

      {selectedSeat && (
        <div className="fixed inset-0 z-50 bg-black/40">
          <div className="absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-[28px] bg-white">
            <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-4 py-3">
              <div className="mx-auto flex max-w-md items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500">
                    Seat Details
                  </p>

                  <h2 className="text-lg font-black">
                    Seat {getSeatNo(selectedSeat.id)}
                  </h2>
                </div>

                <button
                  onClick={closeSeatModal}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mx-auto max-w-md space-y-4 px-4 py-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {getSectionName(selectedSeat.sectionId)}
                    </p>

                    <p className="mt-1 text-sm font-black">Seat Status</p>
                  </div>

                  <StatusBadge status={selectedSeat.status} />
                </div>
              </div>

              {!selectedStudent && (
                <ManualAdmissionCard
                  admissionForm={admissionForm}
                  selectedSeat={selectedSeat}
                  getSeatNo={getSeatNo}
                  onChange={updateAdmissionForm}
                  onSubmit={adminBookSeat}
                  onMakeAvailable={makeSeatAvailable}
                />
              )}

              {selectedStudent && (
                <>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                        <User className="h-5 w-5" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate text-base font-black">
                          {selectedStudent.name}
                        </h3>

                        <p className="text-xs font-semibold text-slate-500">
                          {selectedStudent.admissionNo}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <InfoTile
                        label="Phone"
                        value={selectedStudent.phone}
                        icon={<Phone className="h-3.5 w-3.5" />}
                      />

                      <InfoTile
                        label="Current Seat"
                        value={getSeatNo(selectedStudent.seatId)}
                      />

                      <InfoTile
                        label="Start Date"
                        value={formatDate(selectedStudent.startDate)}
                      />

                      <InfoTile
                        label="End Date"
                        value={formatDate(selectedStudent.endDate)}
                      />

                      <InfoTile
                        label="Days Left"
                        value={`${getDaysLeft(selectedStudent.endDate)} days`}
                      />

                      <InfoTile
                        label="Renewal"
                        value={getRenewalStatus(selectedStudent.endDate)}
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <NotebookPen className="h-4 w-4 text-slate-500" />
                        <h3 className="text-sm font-black">Notes</h3>
                      </div>

                      <button
                        onClick={saveNotes}
                        className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                      >
                        Save
                      </button>
                    </div>

                    <textarea
                      value={notesDraft}
                      onChange={(event) => setNotesDraft(event.target.value)}
                      rows={4}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-blue-600"
                      placeholder="Write notes about payment, timing, renewal..."
                    />
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-slate-500" />
                      <h3 className="text-sm font-black">Payment History</h3>
                    </div>

                    <PaymentCards payments={selectedPayments} />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={renewStudent}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-green-600 px-3 py-3 text-xs font-black text-white"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Renew +30 Days
                    </button>

                    <button
                      onClick={makeSeatAvailable}
                      className="rounded-2xl bg-red-600 px-3 py-3 text-xs font-black text-white"
                    >
                      Make Available
                    </button>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <MoveRight className="h-4 w-4 text-slate-500" />
                      <h3 className="text-sm font-black">Transfer Seat</h3>
                    </div>

                    <div className="flex gap-2">
                      <select
                        value={transferSeatId}
                        onChange={(event) =>
                          setTransferSeatId(event.target.value)
                        }
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-xs font-semibold outline-none"
                      >
                        <option value="">Select available seat</option>

                        {availableSeatsForTransfer.map((seat) => {
                          const section = data.sections.find(
                            (item) => item.id === seat.sectionId
                          );

                          return (
                            <option key={seat.id} value={seat.id}>
                              {getSectionName(seat.sectionId)} -{" "}
                              {getSeatLabel(seat, section)}
                            </option>
                          );
                        })}
                      </select>

                      <button
                        onClick={transferStudent}
                        disabled={!transferSeatId}
                        className="rounded-xl bg-blue-600 px-4 py-3 text-xs font-black text-white disabled:bg-slate-300"
                      >
                        Move
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function ManualAdmissionCard({
  admissionForm,
  selectedSeat,
  getSeatNo,
  onChange,
  onSubmit,
  onMakeAvailable,
}: {
  admissionForm: ManualAdmissionForm;
  selectedSeat: Seat;
  getSeatNo: (seatId: string) => string;
  onChange: <Field extends keyof ManualAdmissionForm>(
    field: Field,
    value: ManualAdmissionForm[Field]
  ) => void;
  onSubmit: () => void;
  onMakeAvailable: () => void;
}) {
  const isAvailable = selectedSeat.status === "available";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-4">
        <h3 className="text-base font-black">Manual Admission</h3>

        <p className="mt-1 text-sm leading-6 text-slate-500">
          Admin can book Seat {getSeatNo(selectedSeat.id)} for students who
          cannot book online.
        </p>
      </div>

      {!isAvailable && (
        <div className="mb-4 rounded-2xl border border-yellow-200 bg-yellow-50 p-3">
          <p className="text-xs font-bold text-yellow-800">
            This seat is currently {selectedSeat.status}. Make it available
            before manual admission.
          </p>

          <button
            onClick={onMakeAvailable}
            className="mt-3 w-full rounded-xl bg-yellow-500 py-2.5 text-xs font-black text-white"
          >
            Make Seat Available
          </button>
        </div>
      )}

      <div className="space-y-3">
        <input
          value={admissionForm.admissionNo}
          onChange={(event) => onChange("admissionNo", event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
          placeholder="Admission / Sr No."
        />

        <input
          value={admissionForm.name}
          onChange={(event) => onChange("name", event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
          placeholder="Student full name"
        />

        <input
          value={admissionForm.phone}
          onChange={(event) => onChange("phone", event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
          placeholder="Phone number"
          maxLength={10}
        />

        <select
          value={admissionForm.preparingFor}
          onChange={(event) => onChange("preparingFor", event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
        >
          <option>UPSC</option>
          <option>MPSC</option>
          <option>SSC</option>
          <option>Banking</option>
          <option>JEE</option>
          <option>NEET</option>
          <option>Other</option>
        </select>

        <input
          type="date"
          value={admissionForm.startDate}
          onChange={(event) => onChange("startDate", event.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={admissionForm.amount}
            onChange={(event) => onChange("amount", event.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
            placeholder="Amount"
          />

          <select
            value={admissionForm.paymentMode}
            onChange={(event) =>
              onChange("paymentMode", event.target.value as Payment["mode"])
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
          >
            <option value="cash">Cash</option>
            <option value="upi">UPI</option>
            <option value="card">Card</option>
            <option value="other">Other</option>
          </select>
        </div>

        <select
          value={admissionForm.paymentStatus}
          onChange={(event) =>
            onChange("paymentStatus", event.target.value as "paid" | "pending")
          }
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
        >
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>

        <textarea
          value={admissionForm.notes}
          onChange={(event) => onChange("notes", event.target.value)}
          rows={3}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm font-semibold outline-none focus:border-blue-600"
          placeholder="Notes"
        />

        <button
          onClick={onSubmit}
          disabled={!isAvailable}
          className="w-full rounded-2xl bg-blue-600 py-3 text-sm font-black text-white disabled:bg-slate-300"
        >
          Book Seat from Admin
        </button>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-white/10 py-3 text-center">
      <p className="text-base font-black">{value}</p>
      <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
        {label}
      </p>
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: SeatStatus | Payment["status"] | Student["status"];
}) {
  const className =
    status === "available" || status === "active" || status === "paid"
      ? "bg-green-100 text-green-700"
      : status === "occupied"
      ? "bg-slate-100 text-slate-700"
      : status === "expired" || status === "failed" || status === "vacated"
      ? "bg-red-100 text-red-700"
      : "bg-yellow-100 text-yellow-700";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold ${className}`}>
      {status}
    </span>
  );
}

function SeatLegend() {
  const items = [
    { label: "Available", className: "bg-green-500 border-green-500" },
    { label: "Selected", className: "bg-blue-600 border-blue-600" },
    { label: "Occupied", className: "bg-slate-300 border-slate-300" },
    { label: "Expired", className: "bg-red-100 border-red-400" },
    { label: "Pending", className: "bg-yellow-100 border-yellow-400" },
  ];

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
      {items.map((item) => (
        <div key={item.label} className="flex items-center gap-2">
          <span className={`h-4 w-4 rounded border ${item.className}`} />
          <span className="font-medium text-slate-600">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

function SeatRow({
  seats,
  columns,
  getSeatClass,
  getSeatDisplayNo,
  onSeatClick,
}: {
  seats: Seat[];
  columns: number;
  getSeatClass: (seat: Seat) => string;
  getSeatDisplayNo: (seat: Seat) => string;
  onSeatClick: (seat: Seat) => void;
}) {
  return (
    <div
      className="grid gap-2"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      }}
    >
      {seats.map((seat) => (
        <button
          key={seat.id}
          onClick={() => onSeatClick(seat)}
          className={`h-10 rounded-xl border text-sm font-black transition active:scale-95 ${getSeatClass(
            seat
          )}`}
        >
          {getSeatDisplayNo(seat)}
        </button>
      ))}
    </div>
  );
}

function InfoTile({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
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

function PaymentCards({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
        No payment history found.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {payments.map((payment) => (
        <div
          key={payment.id}
          className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-black">₹{payment.amount}</p>

              <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                {formatDate(payment.paidAt)} · {payment.mode.toUpperCase()}
              </p>
            </div>

            <StatusBadge status={payment.status} />
          </div>

          {payment.note && (
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {payment.note}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}