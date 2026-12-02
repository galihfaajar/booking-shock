import { Timestamp } from "firebase/firestore";

export type BookingStatus =
  | "pending_payment"
  | "waiting_verification"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show"
  | "rescheduled";

export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "verified"
  | "rejected";

export interface Booking {
  id: string;
  userId?: string;
  customerName: string;
  phone: string;
  motorType: string;
  motorTypeCustom?: string;
  plateNumber?: string;
  complaint: string;
  date: string; // "YYYY-MM-DD"
  timeSlot: string; // "07:00 - 08:30"
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentProofUrl?: string;
  paymentMethod?: "qris" | "transfer" | "ewallet";
  bookingNumber?: string;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Slot {
  id: string;
  date: string;
  time: string;
  isBooked: boolean;
  isBlocked: boolean;
  bookingId?: string;
}

export interface Holiday {
  id: string;
  date: string;
  reason: string;
}

export interface SlotSettings {
  times: string[];
  maxSlotsPerDay: number;
}

export interface WorkshopSettings {
  workshopName: string;
  whatsappNumber: string;
  dpAmount: number;
  servicePrice: number;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  operatingDays: string;
  operatingHours: string;
  weeklyHolidays?: number[]; // 0=Minggu, 1=Senin, ..., 5=Jumat, 6=Sabtu
}

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  role: "customer" | "admin";
  phone?: string;
  createdAt: Timestamp;
}

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  method: "qris" | "transfer" | "ewallet";
  proofUrl: string;
  status: PaymentStatus;
  verifiedAt?: Timestamp;
  createdAt: Timestamp;
}

export const MOTOR_TYPES = [
  "Honda Beat",
  "Honda Vario",
  "Honda PCX",
  "Honda ADV",
  "Honda Supra",
  "Honda CBR",
  "Yamaha Mio",
  "Yamaha NMAX",
  "Yamaha Aerox",
  "Yamaha R15",
  "Yamaha XMAX",
  "Suzuki Satria",
  "Kawasaki Ninja",
  "Lainnya",
];

export const COMPLAINT_EXAMPLES = [
  "Shock depan bunyi",
  "Shock belakang bocor",
  "Motor limbung",
  "Shock terlalu keras",
  "Shock terlalu empuk",
  "Upgrade performa",
  "Servis rutin",
];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending_payment: "Menunggu Pembayaran",
  waiting_verification: "Menunggu Verifikasi",
  confirmed: "Dikonfirmasi",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  no_show: "Tidak Hadir",
  rescheduled: "Dijadwalkan Ulang",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Belum Bayar",
  pending: "Menunggu",
  verified: "Terverifikasi",
  rejected: "Ditolak",
};

export const DEFAULT_TIME_SLOTS = [
  "07:00 - 08:30",
  "08:30 - 10:00",
  "10:00 - 11:30",
  "11:30 - 13:00",
  "13:00 - 14:30",
  "14:30 - 16:00",
  "16:00 - 17:30",
  "17:30 - 19:00",
  "19:00 - 20:30",
  "20:30 - 22:00",
];
