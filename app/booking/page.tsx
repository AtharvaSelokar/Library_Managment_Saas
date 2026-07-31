"use client";

import { AlertCircle, ArrowLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";
import type { Student } from "@/lib/types";

const CURRENT_YEAR = String(new Date().getFullYear());

function getTodayDate() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function addDays(dateString: string, days: number) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  date.setDate(date.getDate() + days);

  const nextYear = date.getFullYear();
  const nextMonth = String(date.getMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getDate()).padStart(2, "0");

  return `${nextYear}-${nextMonth}-${nextDay}`;
}

function generateAdmissionNo(students: Student[]) {
  const maxNumber = students.reduce((max, student) => {
    const match = student.admissionNo?.match(/LN-\d{4}-(\d+)/);
    const number = match ? Number(match[1]) : 0;

    return number > max ? number : max;
  }, 0);

  return `LN-${CURRENT_YEAR}-${String(maxNumber + 1).padStart(4, "0")}`;
}

function generateStudentId(students: Student[]) {
  const maxNumber = students.reduce((max, student) => {
    const match = student.id?.match(/student-(\d+)/);
    const number = match ? Number(match[1]) : 0;

    return number > max ? number : max;
  }, 0);

  return `student-${maxNumber + 1}`;
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

function getSeatLabel(seatNumber: string, side?: string) {
  const numberValue = Number(seatNumber);
  const displayNumber = Number.isNaN(numberValue) ? seatNumber : numberValue;

  return `${getSeatPrefix(side)}${displayNumber}`;
}

function BookingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, setData } = useLibrary();

  const todayDate = useMemo(() => getTodayDate(), []);

  const sectionId =
    searchParams.get("sectionId") || searchParams.get("section") || "";

  const seatId = searchParams.get("seatId") || searchParams.get("seat") || "";

  const selectedSection = useMemo(() => {
    return data.sections.find((section) => section.id === sectionId) || null;
  }, [data.sections, sectionId]);

  const selectedSeat = useMemo(() => {
    if (!selectedSection) return null;

    return (
      data.seats.find(
        (seat) => seat.id === seatId && seat.sectionId === selectedSection.id
      ) ||
      data.seats.find(
        (seat) =>
          seat.seatNumber === seatId && seat.sectionId === selectedSection.id
      ) ||
      data.seats.find(
        (seat) =>
          getSeatLabel(seat.seatNumber, selectedSection.side) === seatId &&
          seat.sectionId === selectedSection.id
      ) ||
      null
    );
  }, [data.seats, selectedSection, seatId]);

  const admissionNo = useMemo(() => {
    return generateAdmissionNo(data.students);
  }, [data.students]);

  const [secondsLeft, setSecondsLeft] = useState(600);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    phone: "",
    preparingFor: "UPSC",
    startDate: todayDate,
  });

  const inputClassName =
    "mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 caret-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  const readOnlyInputClassName =
    "mt-2 w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 font-bold text-slate-700 caret-slate-900 outline-none";

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push("/seats");
          return 0;
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  function updateField(field: keyof typeof form, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  }

  function handleSubmit() {
    if (!selectedSection || !selectedSeat) {
      setError("Please select a valid seat again.");
      return;
    }

    if (selectedSeat.status !== "available") {
      setError("This seat is no longer available. Please select another seat.");
      return;
    }

    if (!form.name.trim()) {
      setError("Please enter student name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      setError("Please enter valid 10 digit mobile number.");
      return;
    }

    if (!form.startDate) {
      setError("Please select start date.");
      return;
    }

    const existingStudentWithPhone = data.students.find(
      (student) =>
        student.phone === form.phone.trim() &&
        (student.status === "active" || student.status === "pending")
    );

    if (existingStudentWithPhone) {
      setError("This phone number already has an active or pending booking.");
      return;
    }

    setIsSubmitting(true);

    const studentId = generateStudentId(data.students);

    const newStudent: Student = {
      id: studentId,
      admissionNo,
      name: form.name.trim(),
      phone: form.phone.trim(),
      preparingFor: form.preparingFor,
      startDate: form.startDate,
      endDate: addDays(form.startDate, 30),
      sectionId: selectedSection.id,
      seatId: selectedSeat.id,
      notes: "",
      status: "pending",
    };

    setData({
      ...data,
      students: [...data.students, newStudent],
      seats: data.seats.map((seat) =>
        seat.id === selectedSeat.id
          ? {
              ...seat,
              status: "pending",
              studentId,
            }
          : seat
      ),
    });

    router.push(
      `/payment?studentId=${studentId}&sectionId=${selectedSection.id}&seatId=${selectedSeat.id}&price=${selectedSection.monthlyPrice}`
    );
  }

  if (!selectedSection || !selectedSeat) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-md p-4 pb-10">
          <button
            onClick={() => router.push("/seats")}
            className="mb-4 flex items-center gap-2 text-slate-600"
          >
            <ArrowLeft size={20} />
            Back to seats
          </button>

          <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex gap-2">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />

              <div>
                <h1 className="font-bold text-red-700">Seat not found</h1>
                <p className="mt-1 text-sm text-red-600">
                  Please go back and select seat again.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isSeatAvailable = selectedSeat.status === "available";

  const seatLabel = getSeatLabel(
    selectedSeat.seatNumber,
    selectedSection.side
  );

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md p-4 pb-10">
        <button
          onClick={() => router.back()}
          className="mb-4 flex items-center gap-2 text-slate-600"
        >
          <ArrowLeft size={20} />
          Back
        </button>

        <h1 className="text-2xl font-bold text-slate-900">Complete Booking</h1>

        <p className="mt-1 text-slate-500">
          Fill student details to reserve your seat
        </p>

        <div className="mt-5 rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
          <p className="text-sm font-semibold text-yellow-700">
            Seat hold expires in {minutes}:{String(seconds).padStart(2, "0")}
          </p>
        </div>

        {!isSeatAvailable && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm font-semibold text-red-700">
              This seat is already {selectedSeat.status}. Please select another
              seat.
            </p>
          </div>
        )}

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">Selected Seat</p>

          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Seat {seatLabel}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {selectedSection.floor} - {selectedSection.side}
          </p>

          <div className="mt-4 flex justify-between">
            <span className="text-slate-600">Monthly Fee</span>
            <span className="font-bold text-slate-900">
              ₹{selectedSection.monthlyPrice}
            </span>
          </div>
        </div>

        <form className="mt-4 space-y-4 rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
          <div>
            <label className="text-sm font-semibold text-slate-700">
              Admission / Sr No.
            </label>

            <input
              type="text"
              value={admissionNo}
              readOnly
              className={readOnlyInputClassName}
              style={{ colorScheme: "light" }}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Full Name
            </label>

            <input
              type="text"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Enter student name"
              className={inputClassName}
              style={{ colorScheme: "light" }}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Phone Number
            </label>

            <input
              type="tel"
              value={form.phone}
              onChange={(event) => updateField("phone", event.target.value)}
              placeholder="Enter mobile number"
              maxLength={10}
              inputMode="numeric"
              className={inputClassName}
              style={{ colorScheme: "light" }}
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Preparing For
            </label>

            <select
              value={form.preparingFor}
              onChange={(event) =>
                updateField("preparingFor", event.target.value)
              }
              className={inputClassName}
              style={{ colorScheme: "light" }}
            >
              <option value="UPSC">UPSC</option>
              <option value="MPSC">MPSC</option>
              <option value="SSC">SSC</option>
              <option value="Banking">Banking</option>
              <option value="JEE">JEE</option>
              <option value="NEET">NEET</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-semibold text-slate-700">
              Start Date
            </label>

            <input
              type="date"
              value={form.startDate}
              min={todayDate}
              onChange={(event) => updateField("startDate", event.target.value)}
              className={inputClassName}
              style={{ colorScheme: "light" }}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm font-semibold text-red-700">{error}</p>
            </div>
          )}

          <button
            type="button"
            disabled={isSubmitting || !isSeatAvailable}
            onClick={handleSubmit}
            className={`w-full rounded-xl py-4 font-semibold ${
              isSubmitting || !isSeatAvailable
                ? "bg-slate-400 text-white"
                : "bg-blue-600 text-white"
            }`}
          >
            {isSubmitting ? "Processing..." : "Continue to Payment"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={null}>
      <BookingPageContent />
    </Suspense>
  );
}