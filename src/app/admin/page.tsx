"use client";

import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import {
  getBookings, getDashboardStats, updateBooking, deleteBooking,
  subscribeToBookings, computeStatsFromBookings,
  getSlotSettings, getWorkshopSettings, checkSlotAvailability,
} from "@/lib/firestore";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { StatCardSkeleton, TableSkeleton } from "@/components/ui/Skeleton";
import { NoDataState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { AdminSettings } from "@/components/admin/AdminSettings";
import {
  LayoutDashboard, CalendarDays, List, Settings, LogOut,
  TrendingUp, Users, CheckCircle2, XCircle, Clock, DollarSign,
  Search, Filter, MoreHorizontal, Eye, Trash2, RefreshCw,
  Loader2, Zap, AlertTriangle, ChevronRight, Menu, X,
  Phone, Bike, FileText, MessageCircle
} from "lucide-react";
import { toast } from "sonner";
import dayjs from "dayjs";
import "dayjs/locale/id";
import {
  cn,
  formatWhatsAppNumber,
  buildWhatsAppReminderMessage,
  getWhatsAppReminderUrl,
} from "@/lib/utils";
import { DEFAULT_TIME_SLOTS, type Booking, type BookingStatus } from "@/types";

dayjs.locale("id");

type AdminTab = "overview" | "bookings" | "calendar" | "settings";

function StatCard({ label, value, icon: Icon, color, change }: {
  label: string; value: string | number; icon: any; color: string; change?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-5"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
        {change && (
          <span className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">
            {change}
          </span>
        )}
      </div>
      <p className="font-display text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-zinc-500 mt-1">{label}</p>
    </motion.div>
  );
}

export default function AdminDashboard() {
  const { user, loading: authLoading, isAdmin, logout } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "all">("all");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [reminderMessage, setReminderMessage] = useState("");
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTimeSlot, setRescheduleTimeSlot] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (selectedBooking) {
      setReminderMessage(buildWhatsAppReminderMessage(selectedBooking));
      setRescheduleDate(selectedBooking.date);
      setRescheduleTimeSlot(selectedBooking.timeSlot);
      setIsRescheduling(false);
    }
  }, [selectedBooking]);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);

  // Redirect to login if not authenticated or not admin
  useEffect(() => {
    if (!authLoading && (!user || !isAdmin)) {
      router.replace("/auth/login");
    }
  }, [authLoading, user, isAdmin, router]);

  // Real-time listener for bookings (only for verified admin)
  useEffect(() => {
    if (authLoading || !user || !isAdmin) return;

    setBookingsLoading(true);
    const unsub = subscribeToBookings((data) => {
      setBookings(data);
      setBookingsLoading(false);
    });

    return () => unsub();
  }, [authLoading, user, isAdmin]);

  const { data: slotSettings } = useQuery({
    queryKey: ["slot-settings"],
    queryFn: getSlotSettings,
  });

  const { data: workshopSettings } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const maxSlotsPerDay = slotSettings?.maxSlotsPerDay || 10;
  const timeSlots = slotSettings?.times?.length ? slotSettings.times : DEFAULT_TIME_SLOTS;

  const stats = useMemo(
    () =>
      computeStatsFromBookings(bookings, {
        dpAmount: workshopSettings?.dpAmount,
        servicePrice: workshopSettings?.servicePrice,
      }),
    [bookings, workshopSettings?.dpAmount, workshopSettings?.servicePrice]
  );
  const statsLoading = bookingsLoading;

  const approveMutation = useMutation({
    mutationFn: (id: string) => updateBooking(id, {
      bookingStatus: "confirmed",
      paymentStatus: "verified",
    }),
    onSuccess: () => {
      toast.success("Booking dikonfirmasi!");
      setSelectedBooking(null);
    },
    onError: (err: any) => {
      toast.error(`Gagal mengkonfirmasi booking: ${err?.message || "Izin ditolak"}`);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => updateBooking(id, {
      bookingStatus: "cancelled",
      paymentStatus: "rejected",
    }),
    onSuccess: () => {
      toast.error("Booking ditolak/dibatalkan.");
      setCancelTarget(null);
      setSelectedBooking(null);
    },
    onError: (err: any) => {
      toast.error(`Gagal membatalkan booking: ${err?.message || "Izin ditolak"}`);
    },
  });

  const completeMutation = useMutation({
    mutationFn: (id: string) => updateBooking(id, {
      bookingStatus: "completed",
    }),
    onSuccess: () => {
      toast.success("Booking ditandai selesai!");
      setSelectedBooking(null);
    },
    onError: (err: any) => {
      toast.error(`Gagal mengupdate booking: ${err?.message || "Izin ditolak"}`);
    },
  });

  const rescheduleMutation = useMutation({
    mutationFn: async ({
      booking,
      date,
      timeSlot,
    }: {
      booking: Booking;
      date: string;
      timeSlot: string;
    }) => {
      const isChanged = date !== booking.date || timeSlot !== booking.timeSlot;
      if (isChanged) {
        const available = await checkSlotAvailability(date, timeSlot);
        if (!available) {
          throw new Error("Slot tanggal & jam tersebut sudah terisi booking lain.");
        }
      }
      await updateBooking(booking.id, {
        date,
        timeSlot,
        bookingStatus: "rescheduled",
      });
      return { ...booking, date, timeSlot, bookingStatus: "rescheduled" as BookingStatus };
    },
    onSuccess: (updatedBooking) => {
      toast.success("Jadwal booking berhasil di-reschedule!");
      setSelectedBooking(updatedBooking);
      setIsRescheduling(false);
    },
    onError: (err: any) => {
      toast.error(err?.message || "Gagal melakukan reschedule.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteBooking(id),
    onSuccess: () => {
      toast.success("Booking dihapus.");
      setDeleteTarget(null);
    },
    onError: (err: any) => {
      toast.error(`Gagal menghapus booking: ${err?.message || "Izin ditolak"}`);
    },
  });

  const filteredBookings = bookings.filter((b) => {
    const matchSearch =
      !search ||
      b.customerName.toLowerCase().includes(search.toLowerCase()) ||
      b.phone.includes(search) ||
      b.motorType.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || b.bookingStatus === statusFilter;
    return matchSearch && matchStatus;
  });

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "bookings", label: "Booking", icon: List },
    { id: "calendar", label: "Kalender", icon: CalendarDays },
    { id: "settings", label: "Pengaturan", icon: Settings },
  ] as const;

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-gradient flex items-center justify-center">
            <Zap className="w-4 h-4 text-white fill-white" />
          </div>
          <div>
            <p className="font-display font-bold text-white text-sm">YonzSuspension</p>
            <p className="text-xs text-zinc-500">Admin Panel</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSidebarOpen(false); }}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
                activeTab === tab.id
                  ? "bg-orange-500/10 text-orange-400 border border-orange-500/20"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              )}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/5">
        <div className="flex items-center gap-2.5 px-3 py-2 mb-2">
          <div className="w-7 h-7 rounded-lg bg-orange-gradient flex items-center justify-center text-xs font-bold text-white">
            A
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">Admin</p>
            <p className="text-xs text-zinc-600 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={() => { logout(); router.push("/"); }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-all"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-56 border-r border-white/5 bg-zinc-900/50 shrink-0 fixed inset-y-0 left-0 z-40">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-56 bg-zinc-900 border-r border-white/5 flex flex-col">
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main */}
      <main className="flex-1 lg:ml-56 min-h-screen">
        {/* Top Bar */}
        <div className="sticky top-0 z-30 flex items-center gap-4 px-6 py-4 border-b border-white/5 bg-zinc-950/80 backdrop-blur-xl">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg bg-white/5 border border-white/10 text-white"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display font-bold text-white text-lg">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h1>
          </div>
          <div className="text-xs text-zinc-500 capitalize">
            {dayjs().format("dddd, DD MMM YYYY")}
          </div>
        </div>

        <div className="p-6">
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statsLoading ? (
                  [1, 2, 3, 4].map((i) => <StatCardSkeleton key={i} />)
                ) : stats ? (
                  <>
                    <StatCard label="Pendapatan DP" value={`Rp${stats.dpRevenue.toLocaleString()}`} icon={DollarSign} color="bg-green-500/10 text-green-400" />
                    <StatCard label="Total Pendapatan Keseluruhan" value={`Rp${stats.totalRevenue.toLocaleString()}`} icon={DollarSign} color="bg-emerald-500/10 text-emerald-400" />
                    <StatCard label="Slot Terisi Hari Ini" value={`${stats.todaySlotsFilled}/${maxSlotsPerDay}`} icon={Users} color="bg-orange-500/10 text-orange-400" />
                    <StatCard label="Menunggu Verifikasi" value={stats.pendingCount} icon={Clock} color="bg-yellow-500/10 text-yellow-400" />
                  </>
                ) : null}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statsLoading ? (
                  [1, 2, 3, 4].map((i) => <StatCardSkeleton key={i} />)
                ) : stats ? (
                  <>
                    <StatCard label="Booking Hari Ini" value={stats.todayTotal} icon={CalendarDays} color="bg-blue-500/10 text-blue-400" />
                    <StatCard label="Booking Bulan Ini" value={stats.monthTotal} icon={TrendingUp} color="bg-purple-500/10 text-purple-400" />
                    <StatCard label="Booking Selesai" value={stats.completedCount} icon={CheckCircle2} color="bg-green-500/10 text-green-400" />
                    <StatCard label="Booking Cancel" value={stats.cancelledCount} icon={XCircle} color="bg-red-500/10 text-red-400" />
                  </>
                ) : null}
              </div>

              {/* Recent bookings */}
              <div className="glass-card">
                <div className="flex items-center justify-between p-5 border-b border-white/5">
                  <h3 className="font-semibold text-white">Booking Terbaru</h3>
                  <button onClick={() => setActiveTab("bookings")} className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1">
                    Lihat semua <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Tanggal</th>
                        <th>Motor</th>
                        <th>Status</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.slice(0, 5).map((b) => (
                        <tr key={b.id}>
                          <td>
                            <div>
                              <p className="font-medium text-white text-sm">{b.customerName}</p>
                              <p className="text-xs text-zinc-600">{b.phone}</p>
                            </div>
                          </td>
                          <td className="text-sm">
                            <p>{dayjs(b.date).format("DD MMM YYYY")}</p>
                            <p className="text-xs text-zinc-600">{b.timeSlot}</p>
                          </td>
                          <td className="text-sm">{b.motorType}</td>
                          <td><BookingStatusBadge status={b.bookingStatus} /></td>
                          <td>
                            <div className="flex items-center gap-1">
                              <button onClick={() => setSelectedBooking(b)} title="Lihat Detail" className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-500 hover:text-white transition-all">
                                <Eye className="w-4 h-4" />
                              </button>
                              <a
                                href={getWhatsAppReminderUrl(b.phone, buildWhatsAppReminderMessage(b))}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Kirim Reminder WhatsApp"
                                className="p-1.5 rounded-lg hover:bg-green-500/10 text-green-400 hover:text-green-300 transition-all"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS TAB */}
          {activeTab === "bookings" && (
            <div className="space-y-4">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Cari nama, WhatsApp, motor..."
                    className="input-field pl-10"
                  />
                </div>
                <div className="relative sm:w-48 shrink-0">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="input-field w-full appearance-none pr-10"
                  >
                    <option value="all" className="bg-zinc-900">Semua Status</option>
                    <option value="pending_payment" className="bg-zinc-900">Menunggu Bayar</option>
                    <option value="waiting_verification" className="bg-zinc-900">Menunggu Verifikasi</option>
                    <option value="confirmed" className="bg-zinc-900">Dikonfirmasi</option>
                    <option value="completed" className="bg-zinc-900">Selesai</option>
                    <option value="cancelled" className="bg-zinc-900">Dibatalkan</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-500"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
              </div>

              {/* Table */}
              <div className="glass-card overflow-hidden">
                {bookingsLoading ? (
                  <div className="p-5"><TableSkeleton rows={6} /></div>
                ) : filteredBookings.length === 0 ? (
                  <NoDataState />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Customer</th>
                          <th>Tanggal & Jam</th>
                          <th>Motor</th>
                          <th>Status Booking</th>
                          <th>Status DP</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBookings.map((b) => (
                          <tr key={b.id}>
                            <td>
                              <div>
                                <p className="font-medium text-white text-sm">{b.customerName}</p>
                                <a href={`https://wa.me/${formatWhatsAppNumber(b.phone)}`} target="_blank" rel="noopener noreferrer" className="text-xs text-green-400 hover:text-green-300 flex items-center gap-1">
                                  <Phone className="w-3 h-3" />{b.phone}
                                </a>
                              </div>
                            </td>
                            <td>
                              <p className="text-sm">{dayjs(b.date).format("DD MMM")}</p>
                              <p className="text-xs text-zinc-500">{b.timeSlot}</p>
                            </td>
                            <td className="text-sm">{b.motorType}</td>
                            <td><BookingStatusBadge status={b.bookingStatus} /></td>
                            <td><PaymentStatusBadge status={b.paymentStatus} /></td>
                            <td>
                              <div className="flex items-center gap-1">
                                <button onClick={() => setSelectedBooking(b)} title="Lihat Detail" className="p-1.5 rounded-lg hover:bg-white/5 text-zinc-400 hover:text-white transition-all">
                                  <Eye className="w-4 h-4" />
                                </button>
                                <a
                                  href={getWhatsAppReminderUrl(b.phone, buildWhatsAppReminderMessage(b))}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Kirim Reminder WhatsApp"
                                  className="p-1.5 rounded-lg hover:bg-green-500/10 text-green-400 hover:text-green-300 transition-all"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                                <button onClick={() => setDeleteTarget(b)} title="Hapus Booking" className="p-1.5 rounded-lg hover:bg-red-500/10 text-zinc-400 hover:text-red-400 transition-all">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CALENDAR TAB */}
          {activeTab === "calendar" && (
            <AdminCalendar
              bookings={bookings}
              maxSlotsPerDay={maxSlotsPerDay}
              onSelectBooking={setSelectedBooking}
            />
          )}

          {/* SETTINGS TAB */}
          {activeTab === "settings" && <AdminSettings />}
        </div>
      </main>

      {/* Booking Detail Modal */}
      <Modal
        isOpen={!!selectedBooking}
        onClose={() => setSelectedBooking(null)}
        title="Detail Booking"
        size="lg"
      >
        {selectedBooking && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Users, label: "Nama", value: selectedBooking.customerName },
                { icon: Phone, label: "WhatsApp", value: selectedBooking.phone },
                { icon: CalendarDays, label: "Tanggal", value: dayjs(selectedBooking.date).format("DD MMMM YYYY") },
                { icon: Clock, label: "Jam", value: selectedBooking.timeSlot },
                { icon: Bike, label: "Motor", value: selectedBooking.motorType },
                { icon: FileText, label: "No. Polisi", value: selectedBooking.plateNumber || "-" },
              ].map((item) => (
                <div key={item.label} className="bg-white/3 rounded-xl p-3 border border-white/5">
                  <p className="text-xs text-zinc-500 mb-1">{item.label}</p>
                  <p className="text-sm font-medium text-white">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white/3 rounded-xl p-3 border border-white/5">
              <p className="text-xs text-zinc-500 mb-1">Kode Booking</p>
              <p className="text-sm font-mono font-bold text-orange-400">{selectedBooking.bookingNumber || `-`}</p>
            </div>

            <div className="flex items-center gap-3">
              <BookingStatusBadge status={selectedBooking.bookingStatus} />
              <PaymentStatusBadge status={selectedBooking.paymentStatus} />
            </div>

            {selectedBooking.paymentProofUrl && (
              <div>
                <p className="text-xs text-zinc-500 mb-2">Bukti Pembayaran</p>
                <img src={selectedBooking.paymentProofUrl} alt="Bukti" className="w-full rounded-xl max-h-48 object-contain bg-zinc-900 border border-white/5" />
              </div>
            )}

            {/* Reminder WhatsApp */}
            <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-green-400 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" />
                  Template Chat Reminder WhatsApp
                </p>
                <span className="text-xs text-zinc-500">Bisa diedit sebelum dikirim</span>
              </div>
              <textarea
                value={reminderMessage}
                onChange={(e) => setReminderMessage(e.target.value)}
                rows={5}
                className="input-field w-full text-xs leading-relaxed resize-none"
              />
              <a
                href={getWhatsAppReminderUrl(selectedBooking.phone, reminderMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white text-sm font-semibold transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                Kirim Reminder WhatsApp
              </a>
            </div>

            {/* Reschedule Section */}
            {selectedBooking.bookingStatus !== "completed" &&
              selectedBooking.bookingStatus !== "cancelled" && (
                <div className="space-y-3">
                  {!isRescheduling ? (
                    <button
                      type="button"
                      onClick={() => setIsRescheduling(true)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 hover:bg-purple-500/20 text-sm font-semibold transition-all"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Reschedule Jadwal
                    </button>
                  ) : (
                    <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4 space-y-3">
                      <p className="text-xs font-semibold text-purple-300 flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5" />
                        Ubah Jadwal Servis (Reschedule)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">Tanggal Baru</label>
                          <input
                            type="date"
                            value={rescheduleDate}
                            onChange={(e) => setRescheduleDate(e.target.value)}
                            className="input-field text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-zinc-400 mb-1">Jam Baru</label>
                          <select
                            value={rescheduleTimeSlot}
                            onChange={(e) => setRescheduleTimeSlot(e.target.value)}
                            className="input-field text-sm"
                          >
                            {timeSlots.map((slot) => {
                              const isTaken = bookings.some(
                                (b) =>
                                  b.id !== selectedBooking.id &&
                                  b.date === rescheduleDate &&
                                  b.timeSlot === slot &&
                                  ["pending_payment", "waiting_verification", "confirmed", "rescheduled"].includes(
                                    b.bookingStatus
                                  )
                              );
                              return (
                                <option key={slot} value={slot} disabled={isTaken} className="bg-zinc-900">
                                  {slot} {isTaken ? "(Terisi)" : ""}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setIsRescheduling(false)}
                          className="btn-secondary flex-1 justify-center py-2 text-xs"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            rescheduleMutation.mutate({
                              booking: selectedBooking,
                              date: rescheduleDate,
                              timeSlot: rescheduleTimeSlot,
                            })
                          }
                          disabled={!rescheduleDate || !rescheduleTimeSlot || rescheduleMutation.isPending}
                          className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition-all disabled:opacity-50"
                        >
                          {rescheduleMutation.isPending ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          Simpan Jadwal Baru
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

            {(selectedBooking.bookingStatus === "waiting_verification" || selectedBooking.bookingStatus === "pending_payment") && (
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => approveMutation.mutate(selectedBooking.id)}
                  disabled={approveMutation.isPending}
                  className="btn-primary flex-1 justify-center py-3"
                >
                  {approveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Approve / Dikonfirmasi
                </button>
                <button
                  onClick={() => setCancelTarget(selectedBooking)}
                  disabled={rejectMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-sm font-semibold transition-all"
                >
                  {rejectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                  Tolak / Batalkan
                </button>
              </div>
            )}

            {(selectedBooking.bookingStatus === "confirmed" || selectedBooking.bookingStatus === "rescheduled") && (
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => completeMutation.mutate(selectedBooking.id)}
                  disabled={completeMutation.isPending}
                  className="btn-primary flex-1 justify-center py-3 bg-emerald-600 hover:bg-emerald-700"
                >
                  {completeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Tandai Selesai Servis
                </button>
                <button
                  onClick={() => setCancelTarget(selectedBooking)}
                  disabled={rejectMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 text-sm font-semibold transition-all"
                >
                  {rejectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                  Batalkan
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Cancel Confirm Modal */}
      <Modal isOpen={!!cancelTarget} onClose={() => setCancelTarget(null)} title="Konfirmasi Pembatalan" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-zinc-300">
            Anda yakin membatalkan booking ini?
            {cancelTarget && (
              <span className="block text-xs text-zinc-500 mt-1.5">
                Customer: <strong className="text-white">{cancelTarget.customerName}</strong> ({cancelTarget.bookingNumber || cancelTarget.date})
              </span>
            )}
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              disabled={rejectMutation.isPending}
              className="btn-secondary flex-1 justify-center"
            >
              Tidak
            </button>
            <button
              type="button"
              onClick={() => cancelTarget && rejectMutation.mutate(cancelTarget.id)}
              disabled={rejectMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-all disabled:opacity-50"
            >
              {rejectMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
              Ya
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Hapus Booking?" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-zinc-400">Booking atas nama <strong className="text-white">{deleteTarget?.customerName}</strong> akan dihapus permanen.</p>
          <div className="flex gap-3">
            <button onClick={() => setDeleteTarget(null)} className="btn-secondary flex-1 justify-center">Batal</button>
            <button
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              disabled={deleteMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 transition-all disabled:opacity-50"
            >
              {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Hapus
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function AdminCalendar({
  bookings,
  maxSlotsPerDay,
  onSelectBooking,
}: {
  bookings: Booking[];
  maxSlotsPerDay: number;
  onSelectBooking: (booking: Booking) => void;
}) {
  const today = dayjs();
  const [viewMonth, setViewMonth] = useState(today.startOf("month"));
  const [selectedDate, setSelectedDate] = useState<string>(today.format("YYYY-MM-DD"));

  const getDateBookings = (dateStr: string) =>
    bookings.filter((b) => b.date === dateStr && b.bookingStatus !== "cancelled");

  const daysInMonth = viewMonth.daysInMonth();
  const startDay = viewMonth.startOf("month").day();
  const selectedDayBookings = getDateBookings(selectedDate);

  return (
    <div className="space-y-6">
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-semibold text-white">Kalender Booking</h2>
          <div className="flex items-center gap-2">
            <button onClick={() => setViewMonth((m) => m.subtract(1, "month"))} className="p-2 rounded-lg bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all">
              ←
            </button>
            <span className="text-sm font-semibold text-white min-w-[140px] text-center capitalize">
              {viewMonth.format("MMMM YYYY")}
            </span>
            <button onClick={() => setViewMonth((m) => m.add(1, "month"))} className="p-2 rounded-lg bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all">
              →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 mb-2">
          {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
            <div key={d} className="text-center text-xs font-semibold text-zinc-600 py-2">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: startDay }).map((_, i) => <div key={`e-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = viewMonth.date(dayNum).format("YYYY-MM-DD");
            const dayBookings = getDateBookings(dateStr);
            const count = dayBookings.length;
            const isToday = dateStr === today.format("YYYY-MM-DD");
            const isSelected = dateStr === selectedDate;

            const dotColor =
              count === 0
                ? ""
                : count >= Math.ceil(maxSlotsPerDay * 0.8)
                ? "bg-red-500"
                : count >= Math.ceil(maxSlotsPerDay * 0.5)
                ? "bg-yellow-500"
                : "bg-green-500";

            return (
              <button
                type="button"
                key={dayNum}
                onClick={() => setSelectedDate(dateStr)}
                className={cn(
                  "relative min-h-[60px] rounded-xl p-1.5 border transition-all text-left",
                  isSelected
                    ? "border-orange-500 bg-orange-500/10"
                    : isToday
                    ? "border-orange-500/40 bg-orange-500/5"
                    : "border-white/5 hover:border-white/10"
                )}
              >
                <span className={cn("text-xs font-medium", isSelected || isToday ? "text-orange-400" : "text-zinc-400")}>
                  {dayNum}
                </span>
                {count > 0 && (
                  <div className="mt-1">
                    <div className={cn("text-xs px-1.5 py-0.5 rounded-md font-semibold text-white", dotColor)}>
                      {count}/{maxSlotsPerDay}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-green-500" /> Longgar</div>
          <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-yellow-500" /> Sedang</div>
          <div className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500" /> Hampir / Penuh</div>
        </div>
      </div>

      {/* Selected Date Bookings List */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-white capitalize">
            Jadwal {dayjs(selectedDate).format("dddd, DD MMMM YYYY")}
          </h3>
          <span className="text-xs text-zinc-500">
            {selectedDayBookings.length}/{maxSlotsPerDay} slot terisi
          </span>
        </div>

        {selectedDayBookings.length === 0 ? (
          <p className="text-sm text-zinc-500">Tidak ada booking aktif pada tanggal ini.</p>
        ) : (
          <div className="space-y-2.5">
            {selectedDayBookings.map((b) => (
              <div
                key={b.id}
                onClick={() => onSelectBooking(b)}
                className="flex items-center justify-between p-3.5 rounded-xl bg-white/3 border border-white/10 hover:border-orange-500/30 cursor-pointer transition-all"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {b.customerName} <span className="text-zinc-500 font-normal">· {b.motorType}</span>
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">{b.timeSlot}</p>
                </div>
                <BookingStatusBadge status={b.bookingStatus} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
