"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { getBookingsByUserId, updateBooking } from "@/lib/firestore";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { BookingCardSkeleton } from "@/components/ui/Skeleton";
import { NoBookingsState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import {
  CalendarDays, Clock, Bike, Phone, FileText,
  RefreshCw, XCircle, Loader2, ArrowRight, User,
  Hash, AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import dayjs from "dayjs";
import "dayjs/locale/id";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookingCalendar } from "@/components/booking/BookingCalendar";
import type { Booking } from "@/types";

dayjs.locale("id");

export default function DashboardPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const [cancelModal, setCancelModal] = useState<Booking | null>(null);
  const [rescheduleModal, setRescheduleModal] = useState<Booking | null>(null);
  const [newDate, setNewDate] = useState<string>("");

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["my-bookings", user?.uid],
    queryFn: () => getBookingsByUserId(user!.uid),
    enabled: !!user,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => updateBooking(id, { bookingStatus: "cancelled" }),
    onSuccess: () => {
      toast.success("Booking dibatalkan. DP hangus.");
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      setCancelModal(null);
    },
    onError: () => toast.error("Gagal membatalkan booking"),
  });

  const rescheduleMutation = useMutation({
    mutationFn: ({ id, date }: { id: string; date: string }) =>
      updateBooking(id, { date, bookingStatus: "waiting_verification" }),
    onSuccess: () => {
      toast.success("Jadwal berhasil diubah!");
      qc.invalidateQueries({ queryKey: ["my-bookings"] });
      setRescheduleModal(null);
      setNewDate("");
    },
    onError: () => toast.error("Gagal mengubah jadwal"),
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-orange-400 animate-spin" />
      </div>
    );
  }

  if (!user) {
    router.replace("/auth/login");
    return null;
  }

  const activeBookings = bookings.filter(
    (b) => !["cancelled", "completed", "no_show"].includes(b.bookingStatus)
  );
  const historyBookings = bookings.filter(
    (b) => ["cancelled", "completed", "no_show"].includes(b.bookingStatus)
  );

  const canReschedule = (booking: Booking) => {
    const today = dayjs().format("YYYY-MM-DD");
    return booking.bookingStatus === "confirmed" && booking.date > today;
  };

  const canCancel = (booking: Booking) => {
    return ["pending_payment", "waiting_verification", "confirmed"].includes(booking.bookingStatus);
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="flex items-center gap-4 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-orange-gradient flex items-center justify-center text-xl font-bold text-white shadow-orange-sm">
              {(user.displayName || user.email || "U")[0].toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">
                Halo, {user.displayName || "Customer"}!
              </h1>
              <p className="text-sm text-zinc-500">{user.email}</p>
            </div>
          </div>
        </motion.div>

        {/* Active Bookings */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-white text-lg">Booking Aktif</h2>
            <Link href="/booking" className="btn-primary text-sm py-2 px-4">
              Booking Baru <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => <BookingCardSkeleton key={i} />)}
            </div>
          ) : activeBookings.length === 0 ? (
            <div className="glass-card">
              <NoBookingsState onBook={() => router.push("/booking")} />
            </div>
          ) : (
            <div className="space-y-4">
              {activeBookings.map((booking, i) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="glass-card p-5"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-xs text-zinc-500 mb-0.5">Nomor Booking</p>
                      <p className="font-mono font-bold text-orange-400">
                        #{booking.id.slice(-8).toUpperCase()}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.bookingStatus} />
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4">
                    <div className="bg-white/3 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <CalendarDays className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-xs text-zinc-500">Tanggal</span>
                      </div>
                      <p className="text-sm font-semibold text-white capitalize">
                        {dayjs(booking.date).format("DD MMM YYYY")}
                      </p>
                    </div>
                    <div className="bg-white/3 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Clock className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-xs text-zinc-500">Jam</span>
                      </div>
                      <p className="text-sm font-semibold text-white">{booking.timeSlot}</p>
                    </div>
                    <div className="bg-white/3 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Bike className="w-3.5 h-3.5 text-orange-400" />
                        <span className="text-xs text-zinc-500">Motor</span>
                      </div>
                      <p className="text-sm font-semibold text-white truncate">{booking.motorType}</p>
                    </div>
                    <div className="bg-white/3 rounded-xl p-3 border border-white/5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-xs text-zinc-500">Status DP</span>
                      </div>
                      <PaymentStatusBadge status={booking.paymentStatus} />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {canReschedule(booking) && (
                      <button
                        onClick={() => setRescheduleModal(booking)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium hover:bg-blue-500/20 transition-all"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Reschedule
                      </button>
                    )}
                    {canCancel(booking) && (
                      <button
                        onClick={() => setCancelModal(booking)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-medium hover:bg-red-500/20 transition-all"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Batalkan
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* History */}
        {historyBookings.length > 0 && (
          <section>
            <h2 className="font-semibold text-white text-lg mb-5">Riwayat Booking</h2>
            <div className="space-y-3">
              {historyBookings.map((booking, i) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-card p-4 opacity-70"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-mono text-sm text-zinc-400">
                        #{booking.id.slice(-8).toUpperCase()}
                      </p>
                      <p className="text-xs text-zinc-600 capitalize mt-0.5">
                        {dayjs(booking.date).format("dddd, DD MMM YYYY")} • {booking.timeSlot}
                      </p>
                    </div>
                    <BookingStatusBadge status={booking.bookingStatus} />
                  </div>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Cancel Modal */}
      <Modal
        isOpen={!!cancelModal}
        onClose={() => setCancelModal(null)}
        title="Batalkan Booking?"
        description="Tindakan ini tidak dapat dibatalkan"
      >
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-300">DP Rp50.000 akan hangus</p>
              <p className="text-xs text-red-400/70 mt-1">
                DP tidak dapat dikembalikan setelah booking dibatalkan.
              </p>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setCancelModal(null)}
            className="btn-secondary flex-1 justify-center"
          >
            Kembali
          </button>
          <button
            onClick={() => cancelModal && cancelMutation.mutate(cancelModal.id)}
            disabled={cancelMutation.isPending}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500 text-white font-semibold text-sm hover:bg-red-600 transition-all disabled:opacity-50"
          >
            {cancelMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
            Ya, Batalkan
          </button>
        </div>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={!!rescheduleModal}
        onClose={() => { setRescheduleModal(null); setNewDate(""); }}
        title="Ubah Jadwal Booking"
        size="lg"
      >
        <div className="space-y-4">
          <BookingCalendar
            selectedDate={newDate}
            onSelect={setNewDate}
          />
          <button
            onClick={() => rescheduleModal && newDate && rescheduleMutation.mutate({ id: rescheduleModal.id, date: newDate })}
            disabled={!newDate || rescheduleMutation.isPending}
            className="btn-primary w-full justify-center py-3.5 disabled:opacity-50"
          >
            {rescheduleMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              "Konfirmasi Jadwal Baru"
            )}
          </button>
        </div>
      </Modal>

      <Footer />
    </div>
  );
}
