"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getHolidays, getWorkshopSettings } from "@/lib/firestore";
import { ChevronLeft, ChevronRight, CalendarDays, AlertCircle } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/id";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import { cn } from "@/lib/utils";

dayjs.extend(isSameOrBefore);
dayjs.locale("id");

interface BookingCalendarProps {
  selectedDate?: string;
  onSelect: (date: string) => void;
}

export function BookingCalendar({ selectedDate, onSelect }: BookingCalendarProps) {
  const today = dayjs();
  const maxDate = today.add(30, "day");
  const [viewMonth, setViewMonth] = useState(today.startOf("month"));

  const { data: holidays = [] } = useQuery({
    queryKey: ["holidays"],
    queryFn: getHolidays,
  });

  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const holidayDates = new Set(holidays.map((h) => h.date));
  const weeklyHolidays = new Set(workshop?.weeklyHolidays || []);

  const startDay = viewMonth.startOf("month").day(); // 0=Sun
  const daysInMonth = viewMonth.daysInMonth();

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
    <div className="glass-card p-6 sm:p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Pilih Tanggal</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Booking tersedia hingga {maxDate.format("DD MMMM YYYY")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMonth((m) => m.subtract(1, "month"))}
            disabled={!canGoPrev}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-30 hover:bg-white/10 transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-white min-w-[140px] text-center capitalize">
            {viewMonth.format("MMMM YYYY")}
          </span>
          <button
            onClick={() => setViewMonth((m) => m.add(1, "month"))}
            disabled={!canGoNext}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-white disabled:opacity-30 hover:bg-white/10 transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 mb-2">
        {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
          <div key={d} className="text-center text-xs font-semibold text-zinc-600 py-2">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Empty cells for start offset */}
        {Array.from({ length: startDay }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {/* Day cells */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const dayNum = i + 1;
          const dateStr = viewMonth.date(dayNum).format("YYYY-MM-DD");
          const status = getDayStatus(dateStr);
          const isSelected = dateStr === selectedDate;
          const isToday = dateStr === today.format("YYYY-MM-DD");
          const isDisabled = status === "past" || status === "out-of-range" || status === "holiday";

          return (
            <motion.button
              key={dayNum}
              whileHover={!isDisabled ? { scale: 1.05 } : {}}
              whileTap={!isDisabled ? { scale: 0.97 } : {}}
              onClick={() => !isDisabled && onSelect(dateStr)}
              disabled={isDisabled}
              className={cn(
                "relative aspect-square flex items-center justify-center rounded-xl text-sm font-medium transition-all",
                isSelected
                  ? "bg-orange-500 text-white shadow-orange-sm"
                  : isToday && !isDisabled
                  ? "border border-orange-500/50 text-orange-400"
                  : status === "holiday"
                  ? "bg-red-500/10 text-red-400/50 cursor-not-allowed"
                  : isDisabled
                  ? "text-zinc-700 cursor-not-allowed"
                  : "text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
              )}
            >
              {dayNum}
              {isToday && !isSelected && (
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-orange-400" />
              )}
              {status === "holiday" && (
                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-red-400" />
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-5 pt-4 border-t border-white/5 flex flex-wrap gap-4 text-xs text-zinc-500">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-orange-500" /> Dipilih
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full border border-orange-500/50" /> Hari ini
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/30" /> Hari libur
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-white/10" /> Tidak tersedia
        </div>
      </div>

      {selectedDate && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 flex items-center gap-2 px-4 py-3 rounded-xl bg-orange-500/10 border border-orange-500/20"
        >
          <CalendarDays className="w-4 h-4 text-orange-400" />
          <span className="text-sm text-orange-300">
            Tanggal dipilih:{" "}
            <strong>{dayjs(selectedDate).format("dddd, DD MMMM YYYY")}</strong>
          </span>
        </motion.div>
      )}
    </div>
  );
}
