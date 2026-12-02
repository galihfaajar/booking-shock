import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import dayjs from "dayjs";
import "dayjs/locale/id";
import type { BookingStatus } from "@/types";

dayjs.locale("id");

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function buildWhatsAppReminderMessage(booking: {
  customerName: string;
  bookingNumber?: string;
  date: string;
  timeSlot: string;
  motorType: string;
  bookingStatus: BookingStatus;
}): string {
  const formattedDate = dayjs(booking.date).format("dddd, DD MMMM YYYY");
  const kode = booking.bookingNumber || "-";

  if (booking.bookingStatus === "pending_payment" || booking.bookingStatus === "waiting_verification") {
    return `Halo Kak ${booking.customerName}, ini dari *Yonz Suspension*.\n\nKami mengingatkan untuk booking servis shockbreaker Anda:\n- Kode Booking: *${kode}*\n- Tanggal: *${formattedDate}*\n- Jam: *${booking.timeSlot}*\n- Motor: *${booking.motorType}*\n\nJika sudah melakukan pembayaran DP Rp50.000, mohon kirimkan bukti transfernya ke chat ini agar jadwal Anda segera kami konfirmasi. Terima kasih! 🙏`;
  }

  if (booking.bookingStatus === "completed") {
    return `Halo Kak ${booking.customerName}, terima kasih sudah servis di *Yonz Suspension*!\n\nServis untuk motor *${booking.motorType}* (Kode: *${kode}*) telah selesai. Jika ada kendala atau pertanyaan seputar shockbreaker motornya, silakan hubungi kami kembali. Terima kasih! 🙏`;
  }

  return `Halo Kak ${booking.customerName}, ini pengingat jadwal servis dari *Yonz Suspension*.\n\nBerikut detail jadwal servis Anda:\n- Kode Booking: *${kode}*\n- Tanggal: *${formattedDate}*\n- Jam: *${booking.timeSlot}*\n- Motor: *${booking.motorType}*\n\nMohon datang tepat waktu sesuai slot yang dipilih (toleransi keterlambatan 30 menit). Sampai jumpa di bengkel! 🙏`;
}

export function getWhatsAppReminderUrl(phone: string, message: string): string {
  const waNumber = formatWhatsAppNumber(phone);
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
}
