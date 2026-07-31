"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import type {
  LibraryData,
  LibrarySettings,
  Payment,
  Seat,
  SeatStatus,
  Section,
  Student,
} from "./types";

const STORAGE_KEY = "laxminarayan-library-data-v2";

const SECTIONS: Section[] = [
  {
    id: "first-right",
    floor: "First Floor",
    side: "Right Side",
    monthlyPrice: 650,
    totalSeats: 58,
    amenities: ["Ducting Cooler", "Plastic Chairs"],
    chairType: "Plastic Chairs",
  },
  {
    id: "first-left",
    floor: "First Floor",
    side: "Left Side",
    monthlyPrice: 750,
    totalSeats: 56,
    amenities: ["Ducting Cooler", "Plastic Chairs"],
    chairType: "Plastic Chairs",
  },
  {
    id: "second-right",
    floor: "Second Floor",
    side: "Right Side",
    monthlyPrice: 800,
    totalSeats: 60,
    amenities: ["Ducting Cooler", "Cushion Chairs"],
    chairType: "Cushion Chairs",
  },
  {
    id: "second-left",
    floor: "Second Floor",
    side: "Left Side",
    monthlyPrice: 800,
    totalSeats: 60,
    amenities: ["Ducting Cooler", "Cushion Chairs"],
    chairType: "Cushion Chairs",
  },
  {
    id: "third-right",
    floor: "Third Floor",
    side: "Right Side",
    monthlyPrice: 1000,
    totalSeats: 60,
    amenities: ["AC", "Foam Seat Chairs"],
    chairType: "Foam Seat Chairs",
  },
  {
    id: "third-left",
    floor: "Third Floor",
    side: "Left Side",
    monthlyPrice: 1000,
    totalSeats: 40,
    amenities: ["AC", "Foam Seat Chairs"],
    chairType: "Foam Seat Chairs",
  },
];

const defaultSettings: LibrarySettings = {
  name: "Laxmi Narayan Study Center",
  address: "Nagpur, Maharashtra",
  phone: "",
  upiId: "",
  openingTime: "06:00",
  closingTime: "23:00",
};

function createSeats(sections: Section[]): Seat[] {
  return sections.flatMap((section) =>
    Array.from({ length: section.totalSeats }, (_, index) => {
      const seatId = `${section.id}-${index + 1}`;

      return {
        id: seatId,
        sectionId: section.id,
        seatNumber: String(index + 1).padStart(2, "0"),
        status: "available" as SeatStatus,
      };
    })
  );
}

const initialData: LibraryData = {
  settings: defaultSettings,
  sections: SECTIONS,
  seats: createSeats(SECTIONS),
  students: [],
  payments: [],
};

type UnknownRecord = Record<string, unknown>;

function isObject(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function toStringValue(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function toNumberValue(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function normalizeStatus(value: unknown): SeatStatus {
  if (
    value === "available" ||
    value === "pending" ||
    value === "occupied" ||
    value === "expired"
  ) {
    return value;
  }

  return "available";
}

function normalizeStudentStatus(value: unknown): Student["status"] {
  if (
    value === "active" ||
    value === "pending" ||
    value === "expired" ||
    value === "vacated"
  ) {
    return value;
  }

  return "pending";
}

function normalizePaymentStatus(value: unknown): Payment["status"] {
  if (value === "paid" || value === "pending" || value === "failed") {
    return value;
  }

  return "pending";
}

function normalizePaymentMode(value: unknown): Payment["mode"] {
  if (
    value === "cash" ||
    value === "upi" ||
    value === "card" ||
    value === "other"
  ) {
    return value;
  }

  if (value === "online") return "upi";

  return "other";
}

function normalizeSections(parsedSections: unknown): Section[] {
  if (!Array.isArray(parsedSections)) return SECTIONS;

  return SECTIONS.map((defaultSection) => {
    const savedSection = parsedSections.find(
      (section) => isObject(section) && section.id === defaultSection.id
    );

    if (!isObject(savedSection)) return defaultSection;

    return {
      ...defaultSection,
      monthlyPrice: toNumberValue(
        savedSection.monthlyPrice,
        defaultSection.monthlyPrice
      ),
      amenities: Array.isArray(savedSection.amenities)
        ? savedSection.amenities.filter(
            (item): item is string => typeof item === "string"
          )
        : defaultSection.amenities,
      chairType: toStringValue(savedSection.chairType, defaultSection.chairType),
    };
  });
}

function normalizeSeats(parsedSeats: unknown, sections: Section[]): Seat[] {
  const freshSeats = createSeats(sections);

  if (!Array.isArray(parsedSeats)) return freshSeats;

  return freshSeats.map((freshSeat) => {
    const savedSeat = parsedSeats.find(
      (seat) => isObject(seat) && seat.id === freshSeat.id
    );

    if (!isObject(savedSeat)) return freshSeat;

    return {
      ...freshSeat,
      status: normalizeStatus(savedSeat.status),
      studentId:
        typeof savedSeat.studentId === "string" ? savedSeat.studentId : undefined,
    };
  });
}

function normalizeStudents(parsedStudents: unknown): Student[] {
  if (!Array.isArray(parsedStudents)) return [];

  return parsedStudents
    .filter(isObject)
    .map((student, index) => ({
      id: toStringValue(student.id, `student-${index + 1}`),
      admissionNo: toStringValue(
        student.admissionNo,
        `LN-2026-${String(index + 1).padStart(4, "0")}`
      ),
      name: toStringValue(student.name),
      phone: toStringValue(student.phone),
      preparingFor: toStringValue(student.preparingFor, "Other"),
      startDate: toStringValue(student.startDate, "2026-06-26"),
      endDate: toStringValue(student.endDate, "2026-07-26"),
      sectionId: toStringValue(student.sectionId),
      seatId: toStringValue(student.seatId),
      notes: toStringValue(student.notes),
      status: normalizeStudentStatus(student.status),
    }));
}

function normalizePayments(parsedPayments: unknown): Payment[] {
  if (!Array.isArray(parsedPayments)) return [];

  return parsedPayments
    .filter(isObject)
    .map((payment, index) => ({
      id: toStringValue(payment.id, `payment-${index + 1}`),
      studentId: toStringValue(payment.studentId),
      amount: toNumberValue(payment.amount, 0),
      mode: normalizePaymentMode(payment.mode),
      status: normalizePaymentStatus(payment.status),
      paidAt:
        toStringValue(payment.paidAt) ||
        toStringValue(payment.date) ||
        "2026-06-26T00:00:00.000Z",
      note: toStringValue(payment.note) || toStringValue(payment.notes),
    }));
}

function readStorageData(): LibraryData {
  if (typeof window === "undefined") {
    return initialData;
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return initialData;
    }

    const parsed = JSON.parse(saved) as unknown;

    if (!isObject(parsed)) {
      return initialData;
    }

    const sections = normalizeSections(parsed.sections);
    const seats = normalizeSeats(parsed.seats, sections);

    return {
      settings: {
        ...defaultSettings,
        ...(isObject(parsed.settings) ? parsed.settings : {}),
      },
      sections,
      seats,
      students: normalizeStudents(parsed.students),
      payments: normalizePayments(parsed.payments),
    };
  } catch {
    return initialData;
  }
}

let currentData: LibraryData = initialData;
let hasLoadedClientStorage = false;

const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function writeStorageData(nextData: LibraryData) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot() {
  return initialData;
}

function getClientSnapshot() {
  if (!hasLoadedClientStorage && typeof window !== "undefined") {
    currentData = readStorageData();
    hasLoadedClientStorage = true;
  }

  return currentData;
}

type LibraryContextValue = {
  data: LibraryData;
  setData: (data: LibraryData) => void;
  resetAllData: () => void;
  updateSettings: (settings: Partial<LibrarySettings>) => void;
};

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const data = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  function setData(nextData: LibraryData) {
    currentData = nextData;
    hasLoadedClientStorage = true;
    writeStorageData(nextData);
    emitChange();
  }

  function resetAllData() {
    currentData = initialData;
    hasLoadedClientStorage = true;
    writeStorageData(initialData);
    emitChange();
  }

  function updateSettings(settings: Partial<LibrarySettings>) {
    const nextData: LibraryData = {
      ...currentData,
      settings: {
        ...currentData.settings,
        ...settings,
      },
    };

    currentData = nextData;
    hasLoadedClientStorage = true;
    writeStorageData(nextData);
    emitChange();
  }

  const value = useMemo(
    () => ({
      data,
      setData,
      resetAllData,
      updateSettings,
    }),
    [data]
  );

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error("useLibrary must be used inside LibraryProvider");
  }

  return context;
}