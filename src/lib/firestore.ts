import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  onSnapshot,
  setDoc,
  limit,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "./firebase";
import {
  Booking,
  BookingStatus,
  PaymentStatus,
  Slot,
  Holiday,
  SlotSettings,
} from "@/types";
import dayjs from "dayjs";

// =================== BOOKINGS ===================
export async function getBookings(date?: string) {
  const bookingsRef = collection(db, "bookings");
  let q;
  if (date) {
    q = query(bookingsRef, where("date", "==", date), orderBy("createdAt", "desc"));
  } else {
    q = query(bookingsRef, orderBy("createdAt", "desc"));
  }
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Booking));
}

export function subscribeToBookings(callback: (bookings: Booking[]) => void) {
  const bookingsRef = collection(db, "bookings");
  return onSnapshot(
    bookingsRef,
    (snap) => {
      const bookings = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Booking));
      bookings.sort((a, b) => {
        const timeA = a.createdAt?.seconds ?? (typeof a.createdAt === "number" ? a.createdAt : 0);
        const timeB = b.createdAt?.seconds ?? (typeof b.createdAt === "number" ? b.createdAt : 0);
        return timeB - timeA;
      });
      callback(bookings);
    },
    (err) => {
      console.error("Realtime bookings subscription error:", err);
    }
  );
}

export function computeStatsFromBookings(bookings: Booking[]) {
  const today = dayjs().format("YYYY-MM-DD");
  const weekStart = dayjs().startOf("week").format("YYYY-MM-DD");
  const monthStart = dayjs().startOf("month").format("YYYY-MM-DD");

  const todayBookings = bookings.filter((b) => b.date === today);
  const weekBookings = bookings.filter((b) => b.date >= weekStart);
  const monthBookings = bookings.filter((b) => b.date >= monthStart);

  const confirmedBookings = bookings.filter((b) => b.bookingStatus === "confirmed");
  const pendingBookings = bookings.filter(
    (b) => b.bookingStatus === "pending_payment" || b.bookingStatus === "waiting_verification"
  );
  const completedBookings = bookings.filter((b) => b.bookingStatus === "completed");
  const cancelledBookings = bookings.filter((b) => b.bookingStatus === "cancelled");

  const dpRevenue = confirmedBookings.length * 50000 + completedBookings.length * 50000;

  return {
    todayTotal: todayBookings.length,
    weekTotal: weekBookings.length,
    monthTotal: monthBookings.length,
    dpRevenue,
    confirmedCount: confirmedBookings.length,
    pendingCount: pendingBookings.length,
    completedCount: completedBookings.length,
    cancelledCount: cancelledBookings.length,
    todaySlotsFilled: todayBookings.filter((b) => b.bookingStatus !== "cancelled").length,
    todaySlotsEmpty: 10 - todayBookings.filter((b) => b.bookingStatus !== "cancelled").length,
  };
}

export async function getBookingById(id: string): Promise<Booking | null> {
  const docRef = doc(db, "bookings", id);
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Booking;
}

export async function createBooking(data: Omit<Booking, "id" | "createdAt" | "updatedAt">) {
  // Remove undefined fields to prevent Firestore 'Unsupported field value: undefined' errors
  const cleanData = Object.fromEntries(
    Object.entries(data).filter(([_, value]) => value !== undefined)
  );

  const ref = await addDoc(collection(db, "bookings"), {
    ...cleanData,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return ref.id;
}

export async function updateBooking(id: string, data: Partial<Booking>) {
  await updateDoc(doc(db, "bookings", id), {
    ...data,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteBooking(id: string) {
  await deleteDoc(doc(db, "bookings", id));
}

export async function getBookingsByUserId(userId: string): Promise<Booking[]> {
  const q = query(
    collection(db, "bookings"),
    where("userId", "==", userId)
  );
  const snap = await getDocs(q);
  const bookings = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Booking));
  // Sort descending by createdAt to avoid needing a Firestore composite index
  return bookings.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);
}

// =================== SLOTS ===================
export async function getSlotsForDate(date: string): Promise<Slot[]> {
  // First check if there are custom slots for this date
  const customSlotsRef = collection(db, "slots");
  const q = query(customSlotsRef, where("date", "==", date));
  const snap = await getDocs(q);

  if (!snap.empty) {
    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Slot));
  }

  // Return default slots
  return getDefaultSlots(date);
}

export function getDefaultSlots(date: string): Slot[] {
  const defaultTimes = [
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

  return defaultTimes.map((time, idx) => ({
    id: `${date}-${idx}`,
    date,
    time,
    isBooked: false,
    isBlocked: false,
  }));
}

export async function checkSlotAvailability(date: string, timeSlot: string): Promise<boolean> {
  const q = query(
    collection(db, "bookings"),
    where("date", "==", date),
    where("timeSlot", "==", timeSlot),
    where("bookingStatus", "in", ["pending_payment", "waiting_verification", "confirmed"])
  );
  const snap = await getDocs(q);
  return snap.empty;
}

export async function getBookedSlotsForDate(date: string): Promise<string[]> {
  const q = query(
    collection(db, "bookings"),
    where("date", "==", date),
    where("bookingStatus", "in", ["pending_payment", "waiting_verification", "confirmed", "rescheduled"])
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data().timeSlot as string);
}

// =================== PAYMENTS ===================
export async function uploadPaymentProof(bookingId: string, file: File): Promise<string> {
  const fileRef = ref(storage, `payments/${bookingId}/${file.name}`);
  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
}

// =================== HOLIDAYS ===================
export async function getHolidays(): Promise<Holiday[]> {
  const snap = await getDocs(collection(db, "holidays"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Holiday));
}

export async function addHoliday(data: Omit<Holiday, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "holidays"), data);
  return ref.id;
}

export async function removeHoliday(id: string): Promise<void> {
  await deleteDoc(doc(db, "holidays", id));
}

// =================== SETTINGS ===================
export async function getSlotSettings(): Promise<SlotSettings | null> {
  const docRef = doc(db, "settings", "slots");
  const snap = await getDoc(docRef);
  if (!snap.exists()) return null;
  return snap.data() as SlotSettings;
}

export async function updateSlotSettings(data: SlotSettings): Promise<void> {
  await setDoc(doc(db, "settings", "slots"), data);
}

// =================== DASHBOARD STATS ===================
export async function getDashboardStats() {
  const today = dayjs().format("YYYY-MM-DD");
  const weekStart = dayjs().startOf("week").format("YYYY-MM-DD");
  const monthStart = dayjs().startOf("month").format("YYYY-MM-DD");

  const allBookings = await getDocs(
    query(collection(db, "bookings"), orderBy("createdAt", "desc"))
  );

  const bookings = allBookings.docs.map((d) => ({ id: d.id, ...d.data() } as Booking));

  const todayBookings = bookings.filter((b) => b.date === today);
  const weekBookings = bookings.filter((b) => b.date >= weekStart);
  const monthBookings = bookings.filter((b) => b.date >= monthStart);

  const confirmedBookings = bookings.filter((b) => b.bookingStatus === "confirmed");
  const pendingBookings = bookings.filter(
    (b) => b.bookingStatus === "pending_payment" || b.bookingStatus === "waiting_verification"
  );
  const completedBookings = bookings.filter((b) => b.bookingStatus === "completed");
  const cancelledBookings = bookings.filter((b) => b.bookingStatus === "cancelled");

  const dpRevenue = confirmedBookings.length * 50000 + completedBookings.length * 50000;

  return {
    todayTotal: todayBookings.length,
    weekTotal: weekBookings.length,
    monthTotal: monthBookings.length,
    dpRevenue,
    confirmedCount: confirmedBookings.length,
    pendingCount: pendingBookings.length,
    completedCount: completedBookings.length,
    cancelledCount: cancelledBookings.length,
    todaySlotsFilled: todayBookings.filter(
      (b) => b.bookingStatus !== "cancelled"
    ).length,
    todaySlotsEmpty: 10 - todayBookings.filter(
      (b) => b.bookingStatus !== "cancelled"
    ).length,
  };
}
