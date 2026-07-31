"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Wind,
  Snowflake,
  Users,
  MapPin,
  Phone,
  ChevronRight,
  Clock,
} from "lucide-react";
import { useLibrary } from "@/lib/store";
import type { Section } from "@/lib/types";
import { useRouter } from "next/navigation";
import { logoutAdmin } from "@/lib/adminAuth";

const FLOOR_ORDER: Section["floor"][] = [
  "First Floor",
  "Second Floor",
  "Third Floor",
];

const FLOOR_META: Record<
  Section["floor"],
  {
    tag: string;
    desc: string;
    Icon: typeof Wind;
  }
> = {
  "First Floor": {
    tag: "Budget",
    Icon: Wind,
    desc: "Ducting cooler · Plastic chairs",
  },
  "Second Floor": {
    tag: "Standard",
    Icon: Wind,
    desc: "Ducting cooler · Cushion chairs",
  },
  "Third Floor": {
    tag: "Premium",
    Icon: Snowflake,
    desc: "Air conditioned · Foam seat chairs",
  },
};

function formatTime(time: string) {
  if (!time) return "Not added";

  const [hourValue, minuteValue = "00"] = time.split(":");
  const hour = Number(hourValue);

  if (Number.isNaN(hour)) return time;

  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;

  return `${displayHour}:${minuteValue} ${suffix}`;
}

export default function HomePage() {
  const { data } = useLibrary();

  const totalSeats = data.seats.length;

  const totalAvailable = data.seats.filter(
    (seat) => seat.status === "available"
  ).length;

  const startingPrice = data.sections.length
    ? Math.min(...data.sections.map((section) => section.monthlyPrice))
    : 0;

  const floorGroups = FLOOR_ORDER.map((floor) => ({
    floor,
    sections: data.sections.filter((section) => section.floor === floor),
  })).filter((group) => group.sections.length > 0);

  return (
    <main className="min-h-screen bg-[#f5f5f5] text-[#111827]">
      <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#111827]">
              <BookOpen className="h-4 w-4 text-white" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-tight">
                {data.settings.name}
              </p>
              <p className="truncate text-[10px] text-[#6b7280]">
                Study Center · {data.settings.address || "Nagpur"}
              </p>
            </div>
          </div>

          <Link
            href="/seats"
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-bold text-white"
          >
            Book Seat <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-lg px-4 pb-3 pt-5">
        <div className="rounded-2xl bg-[#11171a] px-5 py-6 text-white">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
            <span className="text-xs font-medium text-green-400">
              {totalAvailable} seats available now
            </span>
          </div>

          <h1 className="text-xl font-bold leading-snug">
            Book your study seat
            <br />
            at {data.settings.name}
          </h1>

          <p className="mt-1.5 text-sm leading-relaxed text-[#9ca3af]">
            3 floors · AC &amp; cooler sections · Starting ₹{startingPrice}/month
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: "Total Seats", value: totalSeats },
              { label: "Available", value: totalAvailable },
              { label: "Floors", value: floorGroups.length },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-white/10 py-3 text-center"
              >
                <p className="text-xl font-bold">{stat.value}</p>
                <p className="mt-0.5 text-[10px] text-[#9ca3af]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          <Link
            href="/seats"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3.5 text-sm font-bold"
          >
            View Seat Map <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-lg px-4 py-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            { n: "01", title: "Pick floor", sub: "Choose by budget" },
            { n: "02", title: "Select seat", sub: "Live availability" },
            { n: "03", title: "Admin verify", sub: "No double booking" },
          ].map((step) => (
            <div
              key={step.n}
              className="rounded-xl border border-[#e5e7eb] bg-white p-3 text-center"
            >
              <p className="text-xs font-bold text-[#2563eb]">{step.n}</p>
              <p className="mt-1 text-xs font-bold text-[#111827]">
                {step.title}
              </p>
              <p className="mt-0.5 text-[10px] text-[#6b7280]">{step.sub}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-lg px-4 py-3">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#6b7280]">
          Floors &amp; Pricing
        </p>

        <div className="flex flex-col gap-3">
          {floorGroups.map(({ floor, sections }) => {
            const floorMeta = FLOOR_META[floor];
            const FloorIcon = floorMeta.Icon;

            const minPrice = Math.min(
              ...sections.map((section) => section.monthlyPrice)
            );

            const maxPrice = Math.max(
              ...sections.map((section) => section.monthlyPrice)
            );

            const priceLabel =
              minPrice === maxPrice ? `₹${minPrice}` : `₹${minPrice}–${maxPrice}`;

            return (
              <div
                key={floor}
                className="overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white"
              >
                <div className="flex items-center justify-between border-b border-[#f3f4f6] bg-[#f9fafb] px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0 text-[#6b7280]">
                      <FloorIcon className="h-4 w-4" />
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold">{floor}</p>

                        <span className="rounded-full border border-[#e5e7eb] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#6b7280]">
                          {floorMeta.tag}
                        </span>
                      </div>

                      <p className="mt-0.5 text-[11px] text-[#6b7280]">
                        {floorMeta.desc}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-sm font-bold text-[#111827]">
                      {priceLabel}
                    </p>
                    <p className="text-[10px] text-[#6b7280]">per month</p>
                  </div>
                </div>

                <div className="divide-y divide-[#f9fafb]">
                  {sections.map((section) => {
                    const sectionSeats = data.seats.filter(
                      (seat) => seat.sectionId === section.id
                    );

                    const sectionTotal =
                      sectionSeats.length || section.totalSeats || 0;

                    const availableSeats = sectionSeats.filter(
                      (seat) => seat.status === "available"
                    ).length;

                    const pendingSeats = sectionSeats.filter(
                      (seat) => seat.status === "pending"
                    ).length;

                    const occupiedSeats = sectionSeats.filter(
                      (seat) =>
                        seat.status === "occupied" || seat.status === "expired"
                    ).length;

                    const unavailableSeats =
                      pendingSeats + occupiedSeats;

                    const occupiedPercentage = sectionTotal
                      ? Math.round((unavailableSeats / sectionTotal) * 100)
                      : 0;

                    const almostFull = availableSeats <= 10;

                    return (
                      <Link
                        key={section.id}
                        href={`/seats?sectionId=${section.id}`}
                        className="flex items-center gap-3 px-4 py-3.5 transition-colors active:bg-[#f9fafb]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-[#111827]">
                              {section.side}
                            </p>

                            {almostFull && (
                              <span className="rounded-full border border-red-100 bg-red-50 px-1.5 py-0.5 text-[9px] font-bold text-red-500">
                                Almost full
                              </span>
                            )}
                          </div>

                          <div className="mt-1.5 flex items-center gap-2">
                            <div className="h-1 flex-1 rounded-full bg-[#f3f4f6]">
                              <div
                                className="h-full rounded-full bg-[#2563eb]"
                                style={{
                                  width: `${occupiedPercentage}%`,
                                  opacity: 0.6,
                                }}
                              />
                            </div>

                            <span className="shrink-0 text-[10px] text-[#6b7280]">
                              {availableSeats}/{sectionTotal} available
                            </span>
                          </div>

                          <p className="mt-1 text-[10px] text-[#9ca3af]">
                            {pendingSeats} pending · {occupiedSeats} occupied/expired
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <p className="text-sm font-bold text-[#111827]">
                            ₹{section.monthlyPrice}
                          </p>
                          <ChevronRight className="h-4 w-4 text-[#d1d5db]" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-lg px-4 py-3">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#6b7280]">
          Facilities
        </p>

        <div className="grid grid-cols-2 gap-2">
          {[
            { icon: <Snowflake className="h-4 w-4" />, text: "AC on third floor" },
            { icon: <Wind className="h-4 w-4" />, text: "Ducting cooler 1st & 2nd" },
            { icon: <Users className="h-4 w-4" />, text: "Silent study environment" },
            {
              icon: <Clock className="h-4 w-4" />,
              text: `${formatTime(data.settings.openingTime)} – ${formatTime(
                data.settings.closingTime
              )}`,
            },
          ].map((item) => (
            <div
              key={item.text}
              className="flex items-center gap-2.5 rounded-xl border border-[#e5e7eb] bg-white px-3 py-3"
            >
              <span className="text-[#6b7280]">{item.icon}</span>
              <p className="text-xs font-semibold text-[#374151]">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-lg px-4 pb-10 pt-3">
        <div className="rounded-2xl border border-[#e5e7eb] bg-white p-4">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-[#6b7280]">
            Contact
          </p>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#e5e7eb] bg-[#f9fafb]">
                <MapPin className="h-3.5 w-3.5 text-[#6b7280]" />
              </div>

              <div>
                <p className="text-xs font-bold text-[#111827]">
                  {data.settings.name}
                </p>
                <p className="text-xs text-[#6b7280]">
                  {data.settings.address || "Address not added"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#e5e7eb] bg-[#f9fafb]">
                <Phone className="h-3.5 w-3.5 text-[#6b7280]" />
              </div>

              <div>
                <p className="text-xs font-bold text-[#111827]">
                  {data.settings.phone || "Contact library desk"}
                </p>
                <p className="text-xs text-[#6b7280]">For walk-in queries</p>
              </div>
            </div>
          </div>

          <Link
            href="/seats"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#111827] py-3.5 text-sm font-bold text-white"
          >
            Book Your Seat Now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}