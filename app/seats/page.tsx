"use client";

import { ArrowLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useLibrary } from "@/lib/store";
import type { Floor, Seat, Section } from "@/lib/types";

const FLOOR_ORDER: Floor[] = ["First Floor", "Second Floor", "Third Floor"];

const FLOOR_LABEL: Record<Floor, string> = {
  "First Floor": "1st Floor",
  "Second Floor": "2nd Floor",
  "Third Floor": "3rd Floor",
};

const SIDE_ORDER: Section["side"][] = ["Right Side", "Left Side"];

function getUrlSectionId() {
  if (typeof window === "undefined") return "";

  const params = new URLSearchParams(window.location.search);

  return params.get("sectionId") || params.get("section") || "";
}

function getSeatPrefix(section: Section) {
  return section.side === "Right Side" ? "R" : "L";
}

function getSeatDisplayNumber(seatNumber: string) {
  const numberValue = Number(seatNumber);

  if (Number.isNaN(numberValue)) {
    return seatNumber;
  }

  return String(numberValue);
}

function getSeatLabel(seat: Seat, section: Section) {
  return `${getSeatPrefix(section)}${getSeatDisplayNumber(seat.seatNumber)}`;
}

function getSeatsPerTable(section: Section) {
  return section.side === "Right Side" ? 12 : 8;
}

function chunkSeats(seats: Seat[], seatsPerTable: number) {
  const chunks: Seat[][] = [];

  for (let index = 0; index < seats.length; index += seatsPerTable) {
    chunks.push(seats.slice(index, index + seatsPerTable));
  }

  return chunks;
}

export default function SeatsPage() {
  const router = useRouter();
  const { data } = useLibrary();

  const [urlSectionId] = useState(getUrlSectionId);

  const firstSectionId =
    data.sections.find((section) => section.id === urlSectionId)?.id ||
    data.sections[0]?.id ||
    "";

  const [selectedSectionId, setSelectedSectionId] =
    useState<string>(firstSectionId);

  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);

  const selectedSection = useMemo(() => {
    return (
      data.sections.find((section) => section.id === selectedSectionId) ||
      data.sections.find((section) => section.id === urlSectionId) ||
      data.sections[0] ||
      null
    );
  }, [data.sections, selectedSectionId, urlSectionId]);

  const selectedFloorName = selectedSection?.floor || "First Floor";

  const selectedFloorSections = useMemo(() => {
    return data.sections.filter(
      (section) => section.floor === selectedFloorName
    );
  }, [data.sections, selectedFloorName]);

  const sectionSeats = useMemo(() => {
    if (!selectedSection) return [];

    return data.seats
      .filter((seat) => seat.sectionId === selectedSection.id)
      .sort((a, b) => Number(a.seatNumber) - Number(b.seatNumber));
  }, [data.seats, selectedSection]);

  const selectedSeat = useMemo(() => {
    if (!selectedSeatId) return null;

    return sectionSeats.find((seat) => seat.id === selectedSeatId) || null;
  }, [sectionSeats, selectedSeatId]);

  const seatTables = useMemo(() => {
    if (!selectedSection) return [];

    return chunkSeats(sectionSeats, getSeatsPerTable(selectedSection));
  }, [sectionSeats, selectedSection]);

  const availableCount = sectionSeats.filter(
    (seat) => seat.status === "available"
  ).length;

  const pendingCount = sectionSeats.filter(
    (seat) => seat.status === "pending"
  ).length;

  const occupiedCount = sectionSeats.filter(
    (seat) => seat.status === "occupied"
  ).length;

  const expiredCount = sectionSeats.filter(
    (seat) => seat.status === "expired"
  ).length;

  function handleFloorChange(floorName: Floor) {
    const firstSectionOnFloor = data.sections.find(
      (section) => section.floor === floorName
    );

    if (!firstSectionOnFloor) return;

    setSelectedSectionId(firstSectionOnFloor.id);
    setSelectedSeatId(null);
  }

  function handleSideChange(sideName: Section["side"]) {
    const section = selectedFloorSections.find(
      (item) => item.side === sideName
    );

    if (!section) return;

    setSelectedSectionId(section.id);
    setSelectedSeatId(null);
  }

  function goToBooking() {
    if (!selectedSeat || !selectedSection) return;

    if (selectedSeat.status !== "available") {
      setSelectedSeatId(null);
      return;
    }

    const params = new URLSearchParams({
      sectionId: selectedSection.id,
      seatId: selectedSeat.id,
      floor: FLOOR_LABEL[selectedSection.floor],
      section: selectedSection.side,
      seat: getSeatLabel(selectedSeat, selectedSection),
      price: String(selectedSection.monthlyPrice),
    });

    router.push(`/booking?${params.toString()}`);
  }

  function renderSeat(seat: Seat) {
    if (!selectedSection) return null;

    const seatLabel = getSeatLabel(seat, selectedSection);
    const isSelected = selectedSeatId === seat.id;
    const isDisabled = seat.status !== "available";

    return (
      <button
        key={seat.id}
        disabled={isDisabled}
        onClick={() => setSelectedSeatId(seat.id)}
        className={`h-10 rounded-xl border text-sm font-bold transition active:scale-95 disabled:cursor-not-allowed ${
          isSelected
            ? "border-blue-600 bg-blue-600 text-white"
            : seat.status === "occupied"
            ? "border-slate-300 bg-slate-300 text-slate-600"
            : seat.status === "expired"
            ? "border-red-400 bg-red-100 text-red-700"
            : seat.status === "pending"
            ? "border-yellow-400 bg-yellow-100 text-yellow-800"
            : "border-green-500 bg-green-50 text-green-700"
        }`}
      >
        {seatLabel}
      </button>
    );
  }

  if (!selectedSection) {
    return (
      <main className="min-h-screen bg-slate-50 pb-32">
        <div className="mx-auto max-w-md p-4">
          <button
            onClick={() => router.push("/")}
            className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-600"
          >
            <ArrowLeft size={20} />
            Back
          </button>

          <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
            <h1 className="font-bold text-red-700">No sections found</h1>
            <p className="mt-1 text-sm text-red-600">
              Please check your library section data.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-32">
      <div className="mx-auto max-w-md p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-sm font-semibold text-slate-600"
          >
            <ArrowLeft size={20} />
            Back
          </button>

          <button
            onClick={() => router.push("/my-booking")}
            className="flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 shadow-sm"
          >
            <Search size={14} />
            My Booking
          </button>
        </div>

        <h1 className="text-2xl font-black text-slate-900">
          {data.settings.name || "Laxminarayan Library"}
        </h1>

        <p className="mt-1 text-sm font-medium text-slate-500">
          Select your preferred seat
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white p-2 shadow-sm">
          {FLOOR_ORDER.map((floorName) => (
            <button
              key={floorName}
              onClick={() => handleFloorChange(floorName)}
              className={`rounded-xl py-3 text-sm font-bold ${
                selectedFloorName === floorName
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              {FLOOR_LABEL[floorName]}
            </button>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-white p-2 shadow-sm">
          {SIDE_ORDER.map((sideName) => {
            const sideSection = selectedFloorSections.find(
              (section) => section.side === sideName
            );

            if (!sideSection) return null;

            return (
              <button
                key={sideName}
                onClick={() => handleSideChange(sideName)}
                className={`rounded-xl py-3 text-sm font-bold ${
                  selectedSection.side === sideName
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {sideName}
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-slate-900">
                {FLOOR_LABEL[selectedSection.floor]} - {selectedSection.side}
              </h2>

              <p className="mt-1 text-sm font-semibold text-slate-500">
                {seatTables.length} Tables · {sectionSeats.length} Seats
              </p>

              <p className="mt-1 text-xs font-medium text-slate-400">
                {selectedSection.amenities.join(" · ")}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xl font-black text-slate-900">
                ₹{selectedSection.monthlyPrice}
              </p>
              <p className="text-xs font-medium text-slate-500">per month</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 text-center">
            <div className="rounded-xl bg-green-50 py-2">
              <p className="text-lg font-black text-green-700">
                {availableCount}
              </p>
              <p className="text-[10px] font-semibold text-green-700">
                Available
              </p>
            </div>

            <div className="rounded-xl bg-yellow-50 py-2">
              <p className="text-lg font-black text-yellow-700">
                {pendingCount}
              </p>
              <p className="text-[10px] font-semibold text-yellow-700">
                Pending
              </p>
            </div>

            <div className="rounded-xl bg-slate-100 py-2">
              <p className="text-lg font-black text-slate-700">
                {occupiedCount}
              </p>
              <p className="text-[10px] font-semibold text-slate-600">
                Occupied
              </p>
            </div>

            <div className="rounded-xl bg-red-50 py-2">
              <p className="text-lg font-black text-red-700">{expiredCount}</p>
              <p className="text-[10px] font-semibold text-red-700">
                Expired
              </p>
            </div>
          </div>
        </div>

        <SeatLegend />

        <div className="mt-6">
          {seatTables.map((tableSeats, tableIndex) => {
            const seatsPerTable = getSeatsPerTable(selectedSection);
            const half = seatsPerTable / 2;

            const topSeats = tableSeats.slice(0, half);
            const bottomSeats = tableSeats.slice(half, seatsPerTable);

            return (
              <div
                key={tableIndex}
                className="mb-4 rounded-2xl bg-white p-3 shadow-sm"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <p className="text-xs font-bold text-slate-500">
                    Table {tableIndex + 1}
                  </p>

                  <p className="text-xs font-semibold text-slate-400">
                    {tableSeats.length} seats
                  </p>
                </div>

                <div
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${half}, minmax(0, 1fr))`,
                  }}
                >
                  {topSeats.map(renderSeat)}
                </div>

                <div className="my-3 h-4 rounded-full bg-slate-300 shadow-inner" />

                <div
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${half}, minmax(0, 1fr))`,
                  }}
                >
                  {bottomSeats.map(renderSeat)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedSeat && (
        <div className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md">
          <div className="rounded-2xl border bg-white p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-500">
                  Selected Seat
                </p>

                <h2 className="mt-1 text-xl font-black text-slate-900">
                  Seat {getSeatLabel(selectedSeat, selectedSection)}
                </h2>

                <p className="text-sm text-slate-500">
                  {FLOOR_LABEL[selectedSection.floor]} - {selectedSection.side}
                </p>
              </div>

              <button
                onClick={() => setSelectedSeatId(null)}
                className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600"
              >
                Clear
              </button>
            </div>

            <div className="mt-3 flex justify-between text-sm">
              <span className="font-semibold text-slate-500">Monthly Fee</span>
              <span className="font-black text-slate-900">
                ₹{selectedSection.monthlyPrice}
              </span>
            </div>

            <button
              onClick={goToBooking}
              className="mt-4 w-full rounded-xl bg-blue-600 py-3 text-sm font-black text-white"
            >
              Continue Booking
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

function SeatLegend() {
  return (
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
      <div className="flex items-center gap-2">
        <div className="h-4 w-4 rounded bg-green-500" />
        <span className="font-medium text-slate-600">Available</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-4 w-4 rounded bg-blue-600" />
        <span className="font-medium text-slate-600">Selected</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-4 w-4 rounded bg-slate-400" />
        <span className="font-medium text-slate-600">Occupied</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-4 w-4 rounded border border-red-400 bg-red-200" />
        <span className="font-medium text-slate-600">Expired</span>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-4 w-4 rounded border border-yellow-400 bg-yellow-200" />
        <span className="font-medium text-slate-600">Pending</span>
      </div>
    </div>
  );
}