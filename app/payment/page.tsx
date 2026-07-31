"use client";

import { AlertCircle, ArrowLeft, CheckCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";
import type { Payment } from "@/lib/types";

function generatePaymentId(payments: Payment[]) {
  const maxNumber = payments.reduce((max, payment) => {
    const match = payment.id?.match(/payment-(\d+)/);
    const number = match ? Number(match[1]) : 0;

    return number > max ? number : max;
  }, 0);

  return `payment-${maxNumber + 1}`;
}

function getSeatPrefix(side?: string) {
  return side === "Right Side" ? "R" : "L";
}

function getSeatLabel(seatNumber: string, side?: string) {
  const numberValue = Number(seatNumber);
  const displayNumber = Number.isNaN(numberValue) ? seatNumber : numberValue;

  return `${getSeatPrefix(side)}${displayNumber}`;
}

function PaymentPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data, setData } = useLibrary();

  const studentId = searchParams.get("studentId") || "";
  const sectionId = searchParams.get("sectionId") || "";
  const seatId = searchParams.get("seatId") || "";
  const priceParam = searchParams.get("price");

  const paymentType: "admission" | "renewal" =
    searchParams.get("type") === "renewal" ? "renewal" : "admission";

  const isRenewal = paymentType === "renewal";

  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fileInputClassName =
    "mt-3 block w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 caret-slate-900 outline-none file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-700 focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

  const student = useMemo(() => {
    return data.students.find((item) => item.id === studentId) || null;
  }, [data.students, studentId]);

  const section = useMemo(() => {
    return data.sections.find((item) => item.id === sectionId) || null;
  }, [data.sections, sectionId]);

  const seat = useMemo(() => {
    return data.seats.find((item) => item.id === seatId) || null;
  }, [data.seats, seatId]);

  const amount = Number(priceParam || section?.monthlyPrice || 0);

  const existingPayment = useMemo(() => {
    if (!student) return null;

    return (
      data.payments.find((payment) => {
        const note = payment.note?.toLowerCase() || "";

        const matchesType = isRenewal
          ? note.includes("renewal")
          : !note.includes("renewal");

        return (
          payment.studentId === student.id &&
          payment.status === "pending" &&
          matchesType
        );
      }) || null
    );
  }, [data.payments, student, isRenewal]);

  const seatLabel =
    seat && section ? getSeatLabel(seat.seatNumber, section.side) : "-";

  function handleScreenshotChange(file: File | null) {
    setScreenshot(file);
    setError("");
  }

  function handleSubmit() {
    if (!student || !section || !seat) {
      setError("Booking details not found. Please start booking again.");
      return;
    }

    if (!amount || amount <= 0) {
      setError("Payment amount is missing. Please start booking again.");
      return;
    }

    setIsSubmitting(true);

    const paymentId = existingPayment?.id || generatePaymentId(data.payments);

    const paymentNote = isRenewal
      ? screenshot
        ? `Renewal payment pending. Screenshot uploaded: ${screenshot.name}`
        : "Renewal payment pending. Screenshot not uploaded. Admin will verify manually."
      : screenshot
      ? `Admission payment pending. Screenshot uploaded: ${screenshot.name}`
      : "Admission payment pending. Screenshot not uploaded. Admin will verify manually.";

    const newPayment: Payment = {
      id: paymentId,
      studentId: student.id,
      amount,
      mode: "upi",
      status: "pending",
      paidAt: new Date().toISOString(),
      note: paymentNote,
    };

    const updatedPayments = existingPayment
      ? data.payments.map((payment) =>
          payment.id === existingPayment.id ? newPayment : payment
        )
      : [...data.payments, newPayment];

    setData({
      ...data,
      payments: updatedPayments,

      students: isRenewal
        ? data.students
        : data.students.map((item) =>
            item.id === student.id
              ? {
                  ...item,
                  status: "pending",
                }
              : item
          ),

      seats: isRenewal
        ? data.seats
        : data.seats.map((item) =>
            item.id === seat.id
              ? {
                  ...item,
                  status: "pending",
                  studentId: student.id,
                }
              : item
          ),
    });

    setSubmitted(true);
    setIsSubmitting(false);
  }

  if (!student || !section || !seat) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-md p-4">
          <button
            onClick={() => router.push("/seats")}
            className="mb-4 flex items-center gap-2 text-slate-600"
          >
            <ArrowLeft size={20} />
            Back to seats
          </button>

          <div className="mt-10 rounded-3xl border border-red-200 bg-red-50 p-6 shadow-sm">
            <div className="flex gap-3">
              <AlertCircle className="h-6 w-6 shrink-0 text-red-600" />

              <div>
                <h1 className="text-xl font-bold text-red-700">
                  Booking details not found
                </h1>

                <p className="mt-2 text-sm text-red-600">
                  Please go back, select your seat again, and complete booking.
                </p>

                <button
                  onClick={() => router.push("/seats")}
                  className="mt-5 w-full rounded-xl bg-red-600 py-4 font-semibold text-white"
                >
                  Select Seat Again
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-md p-4">
          <div className="mt-10 rounded-3xl bg-white p-6 text-center text-slate-900 shadow-sm">
            <CheckCircle className="mx-auto text-green-600" size={56} />

            <h1 className="mt-4 text-2xl font-bold text-slate-900">
              {isRenewal ? "Renewal Submitted" : "Booking Submitted"}
            </h1>

            <p className="mt-2 text-slate-500">
              {isRenewal
                ? "Your renewal payment is pending. Admin will verify payment and extend your membership."
                : "Your booking is pending. Admin will verify payment and approve your seat."}
            </p>

            <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-left text-slate-900">
              <p className="text-sm text-slate-500">Student</p>
              <p className="font-bold text-slate-900">{student.name}</p>

              <p className="mt-1 text-xs font-semibold text-slate-500">
                Admission / Sr No: {student.admissionNo}
              </p>

              <div className="mt-3 border-t border-slate-200 pt-3">
                <p className="font-bold text-slate-900">Seat {seatLabel}</p>

                <p className="text-sm text-slate-500">
                  {section.floor} - {section.side}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Payment Type: {isRenewal ? "Renewal" : "New Admission"}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Amount: ₹{amount}
                </p>

                <p className="mt-1 text-sm text-yellow-700">
                  Status: Pending admin approval
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {screenshot
                    ? `Screenshot selected: ${screenshot.name}`
                    : "Screenshot not uploaded. Admin can still approve manually."}
                </p>
              </div>
            </div>

            <button
              onClick={() => router.push("/my-booking")}
              className="mt-6 w-full rounded-xl bg-blue-600 py-4 font-semibold text-white"
            >
              Go to My Booking
            </button>

            <button
              onClick={() => router.push("/")}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-white py-4 font-semibold text-slate-700"
            >
              Go to Home
            </button>
          </div>
        </div>
      </main>
    );
  }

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

        <h1 className="text-2xl font-bold text-slate-900">
          {isRenewal ? "Renewal Payment" : "Payment"}
        </h1>

        <p className="mt-1 text-slate-500">
          Pay using UPI. Screenshot is optional because admin can verify
          manually.
        </p>

        <div className="mt-5 rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
          <p className="text-sm text-slate-500">
            {isRenewal ? "Renewal For" : "Selected Seat"}
          </p>

          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Seat {seatLabel}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {section.floor} - {section.side}
          </p>

          <div className="mt-4 flex justify-between gap-4">
            <span className="text-slate-600">Student</span>
            <span className="text-right font-bold text-slate-900">
              {student.name}
            </span>
          </div>

          <div className="mt-3 flex justify-between gap-4">
            <span className="text-slate-600">Admission / Sr No.</span>
            <span className="text-right font-bold text-slate-900">
              {student.admissionNo}
            </span>
          </div>

          <div className="mt-3 flex justify-between gap-4">
            <span className="text-slate-600">Payment Type</span>
            <span className="text-right font-bold text-slate-900">
              {isRenewal ? "Renewal" : "New Admission"}
            </span>
          </div>

          <div className="mt-3 flex justify-between gap-4">
            <span className="text-slate-600">Amount</span>
            <span className="text-right font-bold text-slate-900">
              ₹{amount}
            </span>
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-5 text-center text-slate-900 shadow-sm">
          <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100">
            <div className="text-center">
              <p className="text-sm text-slate-500">Owner UPI QR</p>
              <p className="mt-1 font-bold text-slate-700">QR not added yet</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-slate-500">UPI ID</p>

          <p className="font-bold text-slate-900">
            {data.settings.upiId || "UPI ID not added by admin"}
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 p-4">
          <h2 className="font-bold text-blue-800">Important</h2>

          <p className="mt-1 text-sm leading-6 text-blue-700">
            After paying in your UPI app, come back and click the button below.
            Screenshot is optional. If your browser closes or refreshes, your
            booking details are still saved and admin can verify manually.
          </p>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 text-slate-900 shadow-sm">
          <label className="text-sm font-semibold text-slate-700">
            Upload Payment Screenshot Optional
          </label>

          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              handleScreenshotChange(event.target.files?.[0] || null)
            }
            className={fileInputClassName}
            style={{ colorScheme: "light" }}
          />

          {screenshot && (
            <p className="mt-2 text-sm font-semibold text-green-600">
              Screenshot selected: {screenshot.name}
            </p>
          )}

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <p className="text-sm font-semibold text-red-700">{error}</p>
            </div>
          )}

          <button
            disabled={isSubmitting}
            onClick={handleSubmit}
            className={`mt-5 w-full rounded-xl py-4 font-semibold ${
              isSubmitting
                ? "bg-slate-400 text-white"
                : "bg-blue-600 text-white"
            }`}
          >
            {isSubmitting
              ? "Submitting..."
              : isRenewal
              ? "Submit Renewal for Approval"
              : "Submit for Admin Approval"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default function PaymentPage() {
  return (
    <Suspense fallback={null}>
      <PaymentPageContent />
    </Suspense>
  );
}