"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CalendarDays, Clock, Bike, Share2, ArrowRight, Download, Phone } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { getWorkshopSettings } from "@/lib/firestore";
import { formatWhatsAppNumber } from "@/lib/utils";
import dayjs from "dayjs";
import "dayjs/locale/id";
import type { BookingData } from "@/app/booking/page";

dayjs.locale("id");

interface BookingSuccessProps {
  bookingId: string;
  bookingData: BookingData;
}

export function BookingSuccess({ bookingId, bookingData }: BookingSuccessProps) {
  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const adminWa = formatWhatsAppNumber(workshop?.whatsappNumber || "089691722483");
  const workshopName = workshop?.workshopName || "Yonz Suspension";

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 max-w-lg mx-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="text-center"
        >
          {/* Success icon */}
          <div className="relative inline-flex mb-8">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 200, damping: 15 }}
              className="w-24 h-24 rounded-3xl bg-green-500/10 border border-green-500/20 flex items-center justify-center"
            >
              <CheckCircle2 className="w-12 h-12 text-green-400" />
            </motion.div>
            {/* Ripple */}
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ scale: 0.8, opacity: 0.6 }}
                animate={{ scale: 2.5, opacity: 0 }}
                transition={{ delay: 0.1 * i, duration: 1.5, repeat: Infinity }}
                className="absolute inset-0 rounded-3xl border border-green-500/20"
              />
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h1 className="font-display text-3xl font-bold text-white mb-2">
              Booking Berhasil!
            </h1>
            <p className="text-zinc-400 mb-8">
              Booking Anda sedang diverifikasi. Kami akan konfirmasi segera setelah pembayaran terverifikasi.
            </p>
          </motion.div>

          {/* Booking Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6 text-left mb-6 border-orange-500/10"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <p className="text-xs text-zinc-500 mb-1">Kode Booking</p>
                <p className="font-mono font-bold text-orange-400 text-lg">{bookingData.bookingNumber || `#${bookingId.slice(-8).toUpperCase()}`}</p>
              </div>
              <span className="status-badge bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                Menunggu Verifikasi
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-white/3 rounded-xl">
                <CalendarDays className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-500">Tanggal Servis</p>
                  <p className="text-sm font-semibold text-white capitalize">
                    {dayjs(bookingData.date).format("dddd, DD MMMM YYYY")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white/3 rounded-xl">
                <Clock className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-500">Jam Servis</p>
                  <p className="text-sm font-semibold text-white">{bookingData.timeSlot}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white/3 rounded-xl">
                <Bike className="w-4 h-4 text-orange-400 shrink-0" />
                <div>
                  <p className="text-xs text-zinc-500">Motor</p>
                  <p className="text-sm font-semibold text-white">{bookingData.motorType}</p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-white/5">
              <p className="text-xs text-zinc-500">
                📌 Simpan kode booking di atas. Gunakan untuk cek status booking atau tunjukkan saat tiba di bengkel.
              </p>
            </div>
          </motion.div>

          {/* Info boxes */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 mb-6 text-left"
          >
            <p className="text-sm font-semibold text-blue-300 mb-2">📋 Langkah Selanjutnya</p>
            <ul className="space-y-1.5 text-xs text-zinc-400">
              <li>1. Kirimkan screenshot bukti transfer via WhatsApp ke admin</li>
              <li>2. Setelah bukti dikirim, admin akan memverifikasi dan mengubah status menjadi &quot;Dikonfirmasi&quot;</li>
              <li>3. Datang ke bengkel sesuai jadwal yang dipilih</li>
              <li>4. Tunjukkan kode booking kepada mekanik</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col gap-3"
          >
            <a
              href={`https://wa.me/${adminWa}?text=Halo%20${encodeURIComponent(workshopName)}%2C%20saya%20sudah%20melakukan%20booking%20dengan%20kode%20*${bookingData.bookingNumber || bookingId}*%20atas%20nama%20*${encodeURIComponent(bookingData.customerName)}*%20untuk%20tanggal%20*${encodeURIComponent(dayjs(bookingData.date).format("DD MMMM YYYY"))}*%20jam%20*${encodeURIComponent(bookingData.timeSlot)}*%20motor%20*${encodeURIComponent(bookingData.motorType)}*%2E%0A%0AMohon%20segera%20diverifikasi%20pembayaran%20DP%20saya.%20Terima%20kasih%20%F0%9F%99%8F`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary justify-center py-3.5 bg-green-600 hover:bg-green-700"
            >
              <Phone className="w-4 h-4" />
              Kirim Bukti Transfer via WhatsApp
            </a>
            <Link href={`/cek-booking?kode=${bookingData.bookingNumber || bookingId}`} className="btn-primary justify-center py-3.5">
              Cek Status Booking
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/" className="btn-secondary justify-center py-3.5">
              Kembali ke Beranda
            </Link>
          </motion.div>
        </motion.div>
      </div>
      <Footer />
    </div>
  );
}
