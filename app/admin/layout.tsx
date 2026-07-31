"use client";

import Link from "next/link";
import { FormEvent, ReactNode, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Home, LockKeyhole } from "lucide-react";
import { loginAdmin, useAdminAuth } from "@/lib/adminAuth";
import { useLibrary } from "@/lib/store";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isLoggedIn = useAdminAuth();
  const { data } = useLibrary();

  const libraryName =
    data.settings.name?.trim() || "Laxmi Narayan Study Center";

  const totalSeats = data.seats.length;

  const availableSeats = data.seats.filter(
    (seat) => seat.status === "available"
  ).length;

  if (!isLoggedIn) {
    return (
      <AdminLoginScreen
        redirectTo={pathname || "/admin"}
        libraryName={libraryName}
        address={data.settings.address || "Nagpur, Maharashtra"}
        totalSeats={totalSeats}
        availableSeats={availableSeats}
      />
    );
  }

  return <>{children}</>;
}

function AdminLoginScreen({
  redirectTo,
  libraryName,
  address,
  totalSeats,
  availableSeats,
}: {
  redirectTo: string;
  libraryName: string;
  address: string;
  totalSeats: number;
  availableSeats: number;
}) {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const success = loginAdmin(username, pin);

    if (!success) {
      setError("Wrong username or PIN.");
      return;
    }

    router.replace(redirectTo === "/admin" ? "/admin" : redirectTo);
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="mx-auto max-w-md px-4 py-4">
        

        <section
  className="mt-4 overflow-hidden rounded-[28px] p-5 shadow-xl"
  style={{
    backgroundColor: "#020617",
    color: "#ffffff",
  }}
>
  <div className="flex items-center gap-2">
    <span
      className="h-2.5 w-2.5 rounded-full"
      style={{ backgroundColor: "#22c55e" }}
    />

    <p className="text-sm font-bold" style={{ color: "#86efac" }}>
      {availableSeats} seats available now
    </p>
  </div>

  <h2
    className="mt-5 text-2xl font-black leading-tight"
    style={{ color: "#ffffff" }}
  >
    Admin access for
    <br />
    {libraryName}
  </h2>

  <p
    className="mt-3 text-sm leading-6"
    style={{ color: "#cbd5e1" }}
  >
    Manage seat bookings, students, payments and renewals from one secure
    dashboard.
  </p>

  <div className="mt-5 grid grid-cols-3 gap-2">
    <HeroStat label="Total Seats" value={totalSeats} />
    <HeroStat label="Available" value={availableSeats} />
    <HeroStat label="Floors" value={3} />
  </div>

  
</section>

        <section
          id="admin-login"
          className="mt-4 overflow-hidden rounded-[28px] bg-white shadow-xl"
        >
          <div className="border-b border-slate-100 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <LockKeyhole size={24} />
              </div>

              <div>
                <h2 className="text-xl font-black text-slate-950">
                  Admin Login
                </h2>

                <p className="mt-1 text-xs font-semibold text-slate-500">
                  Protected admin dashboard
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 p-5">
            <div>
              <label className="text-sm font-bold text-slate-700">
                Username
              </label>

              <input
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  setError("");
                }}
                placeholder="Enter username"
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="text-sm font-bold text-slate-700">
                Admin PIN
              </label>

              <input
                value={pin}
                onChange={(event) => {
                  setPin(event.target.value);
                  setError("");
                }}
                placeholder="Enter admin PIN"
                type="password"
                inputMode="numeric"
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm font-semibold outline-none focus:border-blue-600"
              />
            </div>

            {error && (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-3">
                <p className="text-sm font-bold text-red-700">{error}</p>
              </div>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-4 text-sm font-black text-white"
            >
              Login to Admin Panel
              <ArrowRight size={18} />
            </button>

            <p className="text-center text-xs font-semibold leading-5 text-slate-500">
              Only authorized library admin can access this dashboard.
            </p>
          </form>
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
    <div
      className="rounded-2xl p-3 text-center"
      style={{
        backgroundColor: "rgba(255,255,255,0.12)",
      }}
    >
      <p className="text-2xl font-black" style={{ color: "#ffffff" }}>
        {value}
      </p>

      <p className="mt-1 text-[10px] font-bold" style={{ color: "#cbd5e1" }}>
        {label}
      </p>
    </div>
  );
}