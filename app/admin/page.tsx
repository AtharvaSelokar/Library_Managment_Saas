"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle,
  Clock,
  CreditCard,
  IndianRupee,
  LayoutGrid,
  Settings,
  Users,
} from "lucide-react";
import { useLibrary } from "@/lib/store";
import { logoutAdmin } from "@/lib/adminAuth";
import { useRouter } from "next/navigation";


const TODAY_DATE = "2026-06-26";
const CURRENT_MONTH_KEY = "2026-06";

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

export default function AdminDashboardPage() {
  const { data } = useLibrary();
  
  const router = useRouter();

  const totalSeats = data.seats.length;

  const availableSeats = data.seats.filter(
    (seat) => seat.status === "available"
  ).length;

  const occupiedSeats = data.seats.filter(
    (seat) => seat.status === "occupied"
  ).length;

  const pendingSeats = data.seats.filter(
    (seat) => seat.status === "pending"
  ).length;

  const expiredSeats = data.seats.filter(
    (seat) => seat.status === "expired"
  ).length;

  const activeStudents = data.students.filter(
    (student) => student.status === "active"
  ).length;

  const pendingStudents = data.students.filter(
    (student) => student.status === "pending"
  ).length;

  const expiredStudents = data.students.filter(
    (student) => student.status === "expired"
  ).length;

  const pendingPayments = data.payments.filter(
    (payment) => payment.status === "pending"
  ).length;

  const paidPayments = data.payments.filter(
    (payment) => payment.status === "paid"
  );

  const todayCollection = paidPayments
    .filter((payment) => payment.paidAt.slice(0, 10) === TODAY_DATE)
    .reduce((total, payment) => total + payment.amount, 0);

  const monthlyCollection = paidPayments
    .filter((payment) => payment.paidAt.slice(0, 7) === CURRENT_MONTH_KEY)
    .reduce((total, payment) => total + payment.amount, 0);

  const expiringStudents = data.students.filter((student) => {
    if (student.status === "vacated") return false;

    const daysLeft = getDaysLeft(student.endDate);

    return daysLeft >= 0 && daysLeft <= 2;
  }).length;

  const occupancyPercent =
    totalSeats > 0 ? Math.round((occupiedSeats / totalSeats) * 100) : 0;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        <header className="rounded-[28px] border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-black text-blue-700">
                <Building2 size={14} />
                Admin Panel
              </div>

              <h1 className="mt-4 text-2xl font-black leading-tight text-slate-950">
                {data.settings.name || "Laxmi Narayan Study Center"}
              </h1>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Manage seats, students, admissions, payments and settings from
                one mobile dashboard.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2">
  <Link
    href="/"
    className="rounded-xl bg-slate-100 px-3 py-2 text-center text-xs font-black text-slate-700"
  >
    Home
  </Link>

  <button
    onClick={() => {
      logoutAdmin();
      router.push("/admin");
    }}
    className="rounded-xl bg-red-50 px-3 py-2 text-xs font-black text-red-700"
  >
    Logout
  </button>
</div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <HeroStat label="Seats" value={totalSeats} />
            <HeroStat label="Occupied" value={occupiedSeats} />
            <HeroStat label="Use" value={`${occupancyPercent}%`} />
          </div>
        </header>

        <section className="mt-5 grid grid-cols-2 gap-3">
          <MoneyCard
            title="Today Collection"
            value={`₹${todayCollection}`}
            icon={<IndianRupee size={22} />}
            tone="green"
          />

          <MoneyCard
            title="Monthly Collection"
            value={`₹${monthlyCollection}`}
            icon={<CreditCard size={22} />}
            tone="blue"
          />
        </section>

        <section className="mt-5 grid grid-cols-4 gap-2">
          <MiniStat label="Free" value={availableSeats} tone="green" />
          <MiniStat label="Pending" value={pendingSeats} tone="yellow" />
          <MiniStat label="Expired" value={expiredSeats} tone="red" />
          <MiniStat label="Students" value={activeStudents} tone="blue" />
        </section>

        {(pendingStudents > 0 ||
          pendingPayments > 0 ||
          expiringStudents > 0 ||
          expiredStudents > 0) && (
          <section className="mt-5 rounded-2xl border border-yellow-200 bg-yellow-50 p-4">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 shrink-0 text-yellow-700" size={20} />

              <div>
                <h2 className="font-black text-yellow-800">
                  Needs Attention
                </h2>

                <div className="mt-2 space-y-1 text-sm font-semibold text-yellow-700">
                  {pendingStudents > 0 && (
                    <p>{pendingStudents} pending admission request</p>
                  )}

                  {pendingPayments > 0 && (
                    <p>{pendingPayments} payment pending verification</p>
                  )}

                  {expiringStudents > 0 && (
                    <p>{expiringStudents} students expiring in 2 days</p>
                  )}

                  {expiredStudents > 0 && (
                    <p>{expiredStudents} expired students</p>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="mt-6">
          <h2 className="text-xl font-black text-slate-950">Admin Actions</h2>

          <p className="mt-1 text-sm text-slate-500">
            Use these tools for daily library operations
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <AdminActionCard
              href="/admin/seats"
              icon={<LayoutGrid size={22} />}
              title="Seats"
              subtitle="Book, vacate, transfer"
              badge={`${availableSeats} free`}
              tone="blue"
            />

            <AdminActionCard
              href="/admin/students"
              icon={<Users size={22} />}
              title="Students"
              subtitle="Renewal, notes, calls"
              badge={`${activeStudents} active`}
              tone="green"
            />

            <AdminActionCard
              href="/admin/pending-admissions"
              icon={<CalendarClock size={22} />}
              title="Admissions"
              subtitle="Approve new bookings"
              badge={`${pendingStudents} pending`}
              tone="yellow"
            />

            <AdminActionCard
              href="/admin/payments"
              icon={<CreditCard size={22} />}
              title="Payments"
              subtitle="Verify and history"
              badge={`${pendingPayments} pending`}
              tone="purple"
            />

            <AdminActionCard
              href="/admin/settings"
              icon={<Settings size={22} />}
              title="Settings"
              subtitle="Price, UPI, timing"
              badge="Edit"
              tone="slate"
            />

            <AdminActionCard
              href="/seats"
              icon={<Building2 size={22} />}
              title="Student View"
              subtitle="Open public seat map"
              badge="View"
              tone="slate"
            />
          </div>
        </section>

        <section className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-black text-slate-900">Quick Summary</h2>
            <CheckCircle size={18} className="text-green-600" />
          </div>

          <div className="space-y-3 text-sm">
            <SummaryRow label="Total Seats" value={totalSeats} />
            <SummaryRow label="Available Seats" value={availableSeats} />
            <SummaryRow label="Occupied Seats" value={occupiedSeats} />
            <SummaryRow label="Pending Seats" value={pendingSeats} />
            <SummaryRow label="Expired Seats" value={expiredSeats} />
            <SummaryRow label="Active Students" value={activeStudents} />
          </div>
        </section>
      </div>
    </main>
  );
}

function HeroStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3 text-center">
      <p className="text-xl font-black text-slate-950">{value}</p>
      <p className="mt-0.5 text-[10px] font-bold text-slate-500">{label}</p>
    </div>
  );
}

function MoneyCard({
  title,
  value,
  icon,
  tone,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  tone: "green" | "blue";
}) {
  const toneClass =
    tone === "green"
      ? "bg-green-50 text-green-700"
      : "bg-blue-50 text-blue-700";

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div
        className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${toneClass}`}
      >
        {icon}
      </div>

      <p className="text-xs font-bold text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-black text-slate-900">{value}</p>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "green" | "yellow" | "red" | "blue";
}) {
  const toneClass =
    tone === "green"
      ? "bg-green-50 text-green-700"
      : tone === "yellow"
      ? "bg-yellow-50 text-yellow-700"
      : tone === "red"
      ? "bg-red-50 text-red-700"
      : "bg-blue-50 text-blue-700";

  return (
    <div className={`rounded-2xl p-3 text-center ${toneClass}`}>
      <p className="text-xl font-black">{value}</p>
      <p className="mt-0.5 text-[10px] font-bold">{label}</p>
    </div>
  );
}

function AdminActionCard({
  href,
  icon,
  title,
  subtitle,
  badge,
  tone,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge: string;
  tone: "blue" | "green" | "yellow" | "purple" | "slate";
}) {
  const toneClass =
    tone === "blue"
      ? "bg-blue-50 text-blue-700"
      : tone === "green"
      ? "bg-green-50 text-green-700"
      : tone === "yellow"
      ? "bg-yellow-50 text-yellow-700"
      : tone === "purple"
      ? "bg-purple-50 text-purple-700"
      : "bg-slate-100 text-slate-700";

  return (
    <Link
      href={href}
      className="rounded-2xl bg-white p-4 shadow-sm active:scale-[0.99]"
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-2xl ${toneClass}`}
        >
          {icon}
        </div>

        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-black text-slate-600">
          {badge}
        </span>
      </div>

      <h3 className="mt-4 font-black text-slate-900">{title}</h3>

      <p className="mt-1 min-h-9 text-xs font-semibold leading-5 text-slate-500">
        {subtitle}
      </p>

      <div className="mt-3 flex items-center gap-1 text-xs font-black text-blue-600">
        Open
        <ArrowRight size={14} />
      </div>
    </Link>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
      <span className="font-semibold text-slate-500">{label}</span>
      <span className="font-black text-slate-900">{value}</span>
    </div>
  );
}