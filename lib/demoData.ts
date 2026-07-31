import {
  LibrarySettings,
  Payment,
  PendingAdmission,
  Seat,
  Section,
  Student,
} from "./types";

const DEMO_TODAY = "2026-06-25";

export const demoSections: Section[] = [
  {
    id: "first-right",
    name: "First Floor - Right Side",
    floor: "First Floor",
    side: "Right Side",
    monthlyPrice: 650,
    amenities: ["Ducting Cooler", "Plastic Chair", "WiFi"],
    totalSeats: 60,
  },
  {
    id: "first-left",
    name: "First Floor - Left Side",
    floor: "First Floor",
    side: "Left Side",
    monthlyPrice: 750,
    amenities: ["Ducting Cooler", "Plastic Chair", "WiFi"],
    totalSeats: 60,
  },
  {
    id: "second-right",
    name: "Second Floor - Right Side",
    floor: "Second Floor",
    side: "Right Side",
    monthlyPrice: 800,
    amenities: ["Ducting Cooler", "Cushion Chair", "WiFi"],
    totalSeats: 60,
  },
  {
    id: "second-left",
    name: "Second Floor - Left Side",
    floor: "Second Floor",
    side: "Left Side",
    monthlyPrice: 800,
    amenities: ["Ducting Cooler", "Cushion Chair", "WiFi"],
    totalSeats: 60,
  },
  {
    id: "third-right",
    name: "Third Floor - Right Side",
    floor: "Third Floor",
    side: "Right Side",
    monthlyPrice: 1000,
    amenities: ["AC", "Foam Seat", "WiFi"],
    totalSeats: 60,
  },
  {
    id: "third-left",
    name: "Third Floor - Left Side",
    floor: "Third Floor",
    side: "Left Side",
    monthlyPrice: 1000,
    amenities: ["AC", "Foam Seat", "WiFi"],
    totalSeats: 40,
  },
];

function generateSeatsForSection(section: Section): Seat[] {
  return Array.from({ length: section.totalSeats }, (_, index) => {
    const seatNumber = String(index + 1).padStart(3, "0");

    return {
      id: `${section.id}-${seatNumber}`,
      sectionId: section.id,
      seatNo: seatNumber,
      status: "available",
    };
  });
}

function buildDemoSeats(): Seat[] {
  const seats = demoSections.flatMap(generateSeatsForSection);

  const statusMap: Record<string, Seat["status"]> = {
    "first-right-001": "occupied",
    "first-right-002": "occupied",
    "first-right-003": "expired",
    "first-right-004": "pending",
    "first-left-001": "occupied",
    "second-right-005": "occupied",
    "third-right-010": "expired",
    "third-left-007": "occupied",
  };

  return seats.map((seat) => ({
    ...seat,
    status: statusMap[seat.id] ?? seat.status,
  }));
}

function buildDemoStudents(): Student[] {
  return [
    {
      id: "stu-001",
      admissionNo: "LN-2026-001",
      name: "Rahul Sharma",
      phone: "9876543210",
      seatId: "first-right-001",
      sectionId: "first-right",
      startDate: "2026-06-01",
      endDate: "2026-06-30",
      status: "active",
      notes: "Paid by cash. Prefers morning batch.",
    },
    {
      id: "stu-002",
      admissionNo: "LN-2026-002",
      name: "Sneha Patil",
      phone: "9876501234",
      seatId: "first-right-002",
      sectionId: "first-right",
      startDate: "2026-06-05",
      endDate: "2026-07-04",
      status: "active",
      notes: "UPI payment done.",
    },
    {
      id: "stu-003",
      admissionNo: "LN-2026-003",
      name: "Amit Meshram",
      phone: "9988776655",
      seatId: "first-right-003",
      sectionId: "first-right",
      startDate: "2026-05-01",
      endDate: "2026-05-30",
      status: "expired",
      notes: "Renewal pending.",
    },
    {
      id: "stu-004",
      admissionNo: "LN-2026-004",
      name: "Pooja Wankhede",
      phone: "9090909090",
      seatId: "third-left-007",
      sectionId: "third-left",
      startDate: "2026-06-10",
      endDate: "2026-07-09",
      status: "active",
      notes: "AC section student.",
    },
  ];
}

function buildDemoPayments(): Payment[] {
  return [
    {
      id: "pay-001",
      studentId: "stu-001",
      amount: 650,
      mode: "cash",
      status: "paid",
      date: "2026-06-01",
      month: "June 2026",
      notes: "First month admission.",
    },
    {
      id: "pay-002",
      studentId: "stu-002",
      amount: 650,
      mode: "upi",
      status: "paid",
      date: "2026-06-05",
      month: "June 2026",
      referenceNo: "UPI12345",
      notes: "Verified by admin.",
    },
    {
      id: "pay-003",
      studentId: "stu-003",
      amount: 650,
      mode: "cash",
      status: "pending",
      date: "2026-06-01",
      month: "June 2026",
      notes: "Renewal payment pending.",
    },
    {
      id: "pay-004",
      studentId: "stu-004",
      amount: 1000,
      mode: "upi",
      status: "paid",
      date: "2026-06-10",
      month: "June 2026",
      referenceNo: "UPI9988",
      notes: "AC section payment.",
    },
  ];
}

function buildPendingAdmissions(): PendingAdmission[] {
  return [
    {
      id: "pa-001",
      name: "Nikhil Thakre",
      phone: "7777777777",
      seatId: "first-right-004",
      sectionId: "first-right",
      startDate: "2026-06-24",
      amount: 650,
      status: "pending",
      screenshotUrl: "",
      notes: "Online request. Payment screenshot pending.",
    },
  ];
}

export const demoSettings: LibrarySettings = {
  libraryName: "Laxminarayan Study Center",
  upiId: "laxminarayan@upi",
  qrPlaceholder: "Demo QR Placeholder",
};

function cloneData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export function createInitialDemoState() {
  return {
    sections: cloneData(demoSections),
    seats: cloneData(buildDemoSeats()),
    students: cloneData(buildDemoStudents()),
    payments: cloneData(buildDemoPayments()),
    pendingAdmissions: cloneData(buildPendingAdmissions()),
    settings: cloneData(demoSettings),
  };
}

/*
  Compatibility exports for your older pages.

  Some old pages are importing:
  getDaysLeft,
  getStudents,
  pendingAdmissions,
  resetDemoData,
  totalSeats

  So we are keeping those names here to avoid errors.
*/

export const demoState = createInitialDemoState();

export const sections = demoState.sections;
export const seats = demoState.seats;
export const students = demoState.students;
export const payments = demoState.payments;

export const totalSeats = demoState.seats.length;

export const occupiedSeats = demoState.seats.filter(
  (seat) => seat.status === "occupied"
).length;

export const availableSeats = demoState.seats.filter(
  (seat) => seat.status === "available"
).length;

export const expiredSeats = demoState.seats.filter(
  (seat) => seat.status === "expired"
).length;

export const pendingSeats = demoState.seats.filter(
  (seat) => seat.status === "pending"
).length;

export const pendingAdmissionRequests = demoState.pendingAdmissions;

/*
  Important:
  Old app/page.tsx may render pendingAdmissions directly like:
  {pendingAdmissions}

  So pendingAdmissions must be a number, not an array.
*/
export const pendingAdmissions = demoState.pendingAdmissions.length;

export function getStudents() {
  return demoState.students;
}

export function getSeats() {
  return demoState.seats;
}

export function getSections() {
  return demoState.sections;
}

export function getPayments() {
  return demoState.payments;
}

export function getPendingAdmissions() {
  return demoState.pendingAdmissions;
}

export function getSettings() {
  return demoState.settings;
}

export function resetDemoData() {
  return createInitialDemoState();
}

export function getDaysLeft(endDate: string) {
  const today = new Date(DEMO_TODAY);
  const end = new Date(endDate);

  const diff = end.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getRenewalStatus(endDate: string) {
  const daysLeft = getDaysLeft(endDate);

  if (daysLeft < 0) return "Expired";
  if (daysLeft <= 2) return "Expiring Soon";
  return "Active";
}

export function getSectionById(sectionId: string | null) {
  if (!sectionId) return null;

  return demoState.sections.find((section) => section.id === sectionId) || null;
}

export function getSeatById(seatId: string | null) {
  if (!seatId) return null;

  return demoState.seats.find((seat) => seat.id === seatId) || null;
}

export function getStudentBySeatId(seatId: string) {
  return demoState.students.find((student) => student.seatId === seatId) || null;
}

export function getPaymentsByStudentId(studentId: string) {
  return demoState.payments.filter((payment) => payment.studentId === studentId);
}