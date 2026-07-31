export type SeatStatus = "available" | "pending" | "occupied" | "expired";

export type Floor = "First Floor" | "Second Floor" | "Third Floor";

export type Section = {
  id: string;
  floor: Floor;
  side: "Right Side" | "Left Side";
  monthlyPrice: number;
  totalSeats: number;
  amenities: string[];
  chairType: string;
};

export type Seat = {
  id: string;
  sectionId: string;
  seatNumber: string;
  status: SeatStatus;
  studentId?: string;
};

export type Student = {
  id: string;
  admissionNo: string;
  name: string;
  phone: string;
  preparingFor: string;
  startDate: string;
  endDate: string;
  sectionId: string;
  seatId: string;
  notes?: string;
  status: "active" | "pending" | "expired" | "vacated";
};

export type Payment = {
  id: string;
  studentId: string;
  amount: number;
  mode: "cash" | "upi" | "card" | "other";
  status: "paid" | "pending" | "failed";
  paidAt: string;
  note?: string;
};

export type LibrarySettings = {
  name: string;
  address: string;
  phone: string;
  upiId: string;
  openingTime: string;
  closingTime: string;
}; 

export type LibraryData = {
  settings: LibrarySettings;
  sections: Section[];
  seats: Seat[];
  students: Student[];
  payments: Payment[];
};