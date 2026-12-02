"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getWorkshopSettings } from "@/lib/firestore";
import { formatWhatsAppNumber } from "@/lib/utils";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import {
  Search, Loader2, CalendarDays, Clock, Bike, Hash,
  User, Phone, AlertCircle, CheckCircle2, Zap, MessageCircle
} from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/id";
import type { Booking } from "@/types";

dayjs.locale("id");

function CekBookingContent() {
  const searchParams = useSearchParams();
  const [kode, setKode] = useState(searchParams.get("kode") || "");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const [unsubscribe, setUnsubscribe] = useState<(() => void) | null>(null);

  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const adminWa = formatWhatsAppNumber(workshop?.whatsappNumber || "089691722483");
  const workshopName = workshop?.workshopName || "Yonz Suspension";

  useEffect(() => {
    const kodeParam = searchParams.get("kode");
    if (kodeParam) {
      setKode(kodeParam);
      handleSearch(kodeParam);
    }
    return () => {
      if (unsubscribe) unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (searchKode?: string) => {
    const kodeToSearch = (searchKode ?? kode).trim().toUpperCase();
    if (!kodeToSearch) return;

    if (unsubscribe) {
      unsubscribe();
    }

    setLoading(true);
    setError(null);
    setBooking(null);
    setSearched(true);

    const q = query(
      collection(db, "bookings"),
      where("bookingNumber", "==", kodeToSearch)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setLoading(false);
        if (snap.empty) {
          setError("Kode booking tidak ditemukan. Pastikan kode yang Anda masukkan sudah benar.");
          setBooking(null);
        } else {
          const doc = snap.docs[0];
          setBooking({ id: doc.id, ...doc.data() } as Booking);
          setError(null);
        }
      },
      (err) => {
        setLoading(false);
        setError("Terjadi kesalahan saat mencari booking. Coba lagi.");
        console.error("Realtime booking lookup error:", err);
      }
    );

    setUnsubscribe(() => unsub);
  };

  const statusSteps = [
    { key: "waiting_verification", label: "Menunggu Verifikasi" },
    { key: "confirmed", label: "Dikonfirmasi" },
    { key: "completed", label: "Selesai" },
  ];

  const getStepIndex = (status: string) => {
    return statusSteps.findIndex((s) => s.key === status);
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />

      <div className="pt-24 pb-16 px-4 sm:px-6 max-w-lg mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium">
            <Zap className="w-3.5 h-3.5 fill-orange-400" />
            Cek Status Booking
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
            Status Booking Anda
          </h1>
          <p className="text-zinc-400">
            Masukkan kode booking untuk melihat status servis Anda.
          </p>
        </motion.div>

        {/* Search Box */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 mb-6"
        >
          <label className="block text-sm font-medium text-zinc-300 mb-2">
            <Hash className="w-3.5 h-3.5 inline mr-1.5 text-orange-400" />
            Kode Booking
          </label>
          <div className="flex gap-3">
            <input
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Contoh: YNZ-260908-1234"
              className="input-field flex-1 font-mono tracking-wider"
            />
            <button
              onClick={() => handleSearch()}
              disabled={loading || !kode.trim()}
              className="btn-primary px-5 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
            </button>
          </div>
          <p className="text-xs text-zinc-600 mt-2">
            Kode booking dapat ditemukan di halaman konfirmasi atau pesan yang diterima.
          </p>
        </motion.div>

        {/* Results */}
        <AnimatePresence mode="wait">
          {loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-12"
            >
              <Loader2 className="w-8 h-8 animate-spin text-orange-400 mx-auto mb-3" />
              <p className="text-zinc-500 text-sm">Mencari booking...</p>
            </motion.div>
          )}

          {!loading && error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="glass-card p-6 border-red-500/20 text-center"
            >
              <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
              <p className="text-white font-semibold mb-1">Booking Tidak Ditemukan</p>
              <p className="text-zinc-500 text-sm">{error}</p>
            </motion.div>
          )}

          {!loading && booking && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Kode & Status */}
              <div className="glass-card p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="text-xs text-zinc-500 mb-1">Kode Booking</p>
                    <p className="font-mono font-bold text-orange-400 text-xl">
                      {booking.bookingNumber || `#${booking.id.slice(-8).toUpperCase()}`}
                    </p>
                  </div>
                  <BookingStatusBadge status={booking.bookingStatus} />
                </div>

                {/* Progress Steps */}
                {booking.bookingStatus !== "cancelled" && booking.bookingStatus !== "no_show" && (
                  <div className="mb-5">
                    <div className="flex items-center">
                      {statusSteps.map((step, idx) => {
                        const currentIdx = getStepIndex(booking.bookingStatus);
                        const isDone = idx <= currentIdx;
                        const isActive = idx === currentIdx;
                        return (
                          <div key={step.key} className="flex items-center flex-1">
                            <div className="flex flex-col items-center gap-1 flex-1">
                              <div
                                className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                                  isDone
                                    ? "bg-orange-500 border-orange-500"
                                    : "bg-zinc-900 border-zinc-700"
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                                ) : (
                                  <div className="w-2 h-2 rounded-full bg-zinc-700" />
                                )}
                              </div>
                              <span
                                className={`text-xs text-center leading-tight ${
                                  isActive
                                    ? "text-orange-400 font-semibold"
                                    : isDone
                                    ? "text-zinc-300"
                                    : "text-zinc-600"
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                            {idx < statusSteps.length - 1 && (
                              <div
                                className={`h-px flex-1 mb-5 transition-all ${
                                  idx < currentIdx ? "bg-orange-500" : "bg-zinc-800"
                                }`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Detail Info */}
                <div className="space-y-2.5">
                  {[
                    { icon: User, label: "Nama", value: booking.customerName },
                    { icon: Phone, label: "WhatsApp", value: booking.phone },
                    {
                      icon: CalendarDays,
                      label: "Tanggal Servis",
                      value: dayjs(booking.date).format("dddd, DD MMMM YYYY"),
                    },
                    { icon: Clock, label: "Jam Servis", value: booking.timeSlot },
                    { icon: Bike, label: "Motor", value: booking.motorType },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center gap-3 p-3 bg-white/3 rounded-xl border border-white/5"
                    >
                      <item.icon className="w-4 h-4 text-orange-400 shrink-0" />
                      <div className="flex-1 flex items-center justify-between gap-3 min-w-0">
                        <span className="text-xs text-zinc-500 shrink-0">{item.label}</span>
                        <span className="text-sm font-medium text-white text-right capitalize truncate">
                          {item.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Status */}
              <div className="glass-card p-4 flex items-center justify-between">
                <span className="text-sm text-zinc-400">Status Pembayaran</span>
                <PaymentStatusBadge status={booking.paymentStatus} />
              </div>

              {/* Cancelled Warning */}
              {(booking.bookingStatus === "cancelled" || booking.bookingStatus === "no_show") && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4 text-sm text-red-300">
                  <p className="font-semibold mb-1">Booking Ini Tidak Aktif</p>
                  <p className="text-zinc-400 text-xs">
                    Booking ini telah dibatalkan atau ditandai tidak hadir. Silakan hubungi admin jika ada pertanyaan.
                  </p>
                </div>
              )}

              {/* Hubungi Admin / Reschedule via WhatsApp */}
              <a
                href={`https://wa.me/${adminWa}?text=${encodeURIComponent(
                  `Halo ${workshopName}, saya ingin menanyakan / mengajukan perubahan jadwal untuk booking kode *${booking.bookingNumber || booking.id}* atas nama *${booking.customerName}* (${dayjs(booking.date).format("DD MMMM YYYY")}, ${booking.timeSlot}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Hubungi Admin / Reschedule via WhatsApp
              </a>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Footer />
    </div>
  );
}

export default function CekBookingPage() {
  return (
    <Suspense>
      <CekBookingContent />
    </Suspense>
  );
}
