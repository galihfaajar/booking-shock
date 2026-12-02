"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getBookedSlotsForDate, getHolidays, getSlotSettings, getWorkshopSettings } from "@/lib/firestore";
import { DEFAULT_TIME_SLOTS } from "@/types";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { CalendarDays, Clock, CheckCircle2, XCircle, ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/id";
import Link from "next/link";
import { cn } from "@/lib/utils";

dayjs.locale("id");

export default function JadwalPage() {
  const today = dayjs();
  const maxDate = today.add(30, "day");
  const [viewMonth, setViewMonth] = useState(today.startOf("month"));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const { data: holidays = [] } = useQuery({
    queryKey: ["holidays"],
    queryFn: getHolidays,
  });

  const { data: slotSettings } = useQuery({
    queryKey: ["slot-settings"],
    queryFn: getSlotSettings,
  });

  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const timeSlots = slotSettings?.times?.length ? slotSettings.times : DEFAULT_TIME_SLOTS;

  const { data: bookedSlots = [], isLoading: slotsLoading } = useQuery({
    queryKey: ["booked-slots-jadwal", selectedDate],
    queryFn: () => getBookedSlotsForDate(selectedDate!),
    enabled: !!selectedDate,
  });

  const holidayDates = new Set(holidays.map((h) => h.date));
  const weeklyHolidays = new Set(workshop?.weeklyHolidays || []);
  const daysInMonth = viewMonth.daysInMonth();
  const startDay = viewMonth.startOf("month").day();

  const canGoPrev = viewMonth.isAfter(today.startOf("month"));
  const canGoNext = viewMonth.isBefore(maxDate.startOf("month"));

  const getDayStatus = (dateStr: string) => {
    const d = dayjs(dateStr);
    if (d.isBefore(today, "day")) return "past";
    if (d.isAfter(maxDate, "day")) return "out-of-range";
    if (holidayDates.has(dateStr) || weeklyHolidays.has(d.day())) return "holiday";
    return "available";
  };

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />
      <div className="pt-24 pb-16 px-4 sm:px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
            Jadwal <span className="orange-gradient-text">Tersedia</span>
          </h1>
          <p className="text-zinc-400">
            Pilih tanggal untuk melihat slot yang masih tersedia.
            Booking tersedia hingga {maxDate.format("DD MMMM YYYY")}.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Calendar */}
          <div className="lg:col-span-3 glass-card p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-white">Pilih Tanggal</h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setViewMonth((m) => m.subtract(1, "month"))}
                  disabled={!canGoPrev}
                  className="p-2 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold text-white min-w-[130px] text-center capitalize">
                  {viewMonth.format("MMMM YYYY")}
                </span>
                <button
                  onClick={() => setViewMonth((m) => m.add(1, "month"))}
                  disabled={!canGoNext}
                  className="p-2 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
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
                const status = getDayStatus(dateStr);
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === today.format("YYYY-MM-DD");
                const isDisabled = status !== "available";

                return (
                  <motion.button
                    key={dayNum}
                    whileHover={!isDisabled ? { scale: 1.05 } : {}}
                    whileTap={!isDisabled ? { scale: 0.97 } : {}}
                    onClick={() => !isDisabled && setSelectedDate(dateStr)}
                    disabled={isDisabled}
                    className={cn(
                      "aspect-square flex items-center justify-center rounded-xl text-sm font-medium transition-all relative",
                      isSelected ? "bg-orange-500 text-white shadow-orange-sm"
                        : isToday ? "border border-orange-500/50 text-orange-400"
                        : status === "holiday" ? "bg-red-500/10 text-red-400/40 cursor-not-allowed"
                        : isDisabled ? "text-zinc-700 cursor-not-allowed"
                        : "text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
                    )}
                  >
                    {dayNum}
                    {isToday && !isSelected && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-orange-400" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Slot Detail */}
          <div className="lg:col-span-2 space-y-4">
            {!selectedDate ? (
              <div className="glass-card p-8 flex flex-col items-center justify-center text-center h-full">
                <CalendarDays className="w-10 h-10 text-zinc-600 mb-3" />
                <p className="text-sm font-medium text-zinc-400">Pilih tanggal di kalender</p>
                <p className="text-xs text-zinc-600 mt-1">untuk melihat slot tersedia</p>
              </div>
            ) : (
              <div className="glass-card p-5">
                <h3 className="font-semibold text-white mb-1 capitalize">
                  {dayjs(selectedDate).format("dddd, DD MMMM YYYY")}
                </h3>
                <p className="text-xs text-zinc-500 mb-4">
                  {slotsLoading ? "Memuat..." : `${Math.max(0, timeSlots.length - bookedSlots.length)} slot tersedia`}
                </p>

                <div className="space-y-2">
                  {timeSlots.map((slot) => {
                    const isBooked = bookedSlots.includes(slot);
                    return (
                      <div
                        key={slot}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-xl border transition-all",
                          isBooked
                            ? "border-white/5 bg-white/2 opacity-50"
                            : "border-green-500/20 bg-green-500/5"
                        )}
                      >
                        <Clock className={cn("w-4 h-4", isBooked ? "text-zinc-600" : "text-green-400")} />
                        <span className={cn("text-sm font-medium flex-1", isBooked ? "text-zinc-600" : "text-white")}>
                          {slot}
                        </span>
                        {isBooked ? (
                          <span className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded-full">
                            Penuh
                          </span>
                        ) : (
                          <span className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-full">
                            Tersedia
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!slotsLoading && (
                  <Link
                    href={`/booking?date=${selectedDate}`}
                    className="btn-primary w-full justify-center mt-5"
                  >
                    Booking Tanggal Ini
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
