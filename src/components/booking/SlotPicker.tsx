"use client";

import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { getBookedSlotsForDate, getSlotSettings } from "@/lib/firestore";
import { DEFAULT_TIME_SLOTS } from "@/types";
import { Clock, ArrowLeft, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import dayjs from "dayjs";
import "dayjs/locale/id";
import { cn } from "@/lib/utils";

dayjs.locale("id");

interface SlotPickerProps {
  date: string;
  selectedSlot?: string;
  onSelect: (slot: string) => void;
  onBack: () => void;
}

export function SlotPicker({ date, selectedSlot, onSelect, onBack }: SlotPickerProps) {
  const { data: slotSettings } = useQuery({
    queryKey: ["slot-settings"],
    queryFn: getSlotSettings,
  });

  const timeSlots = slotSettings?.times?.length ? slotSettings.times : DEFAULT_TIME_SLOTS;

  const { data: bookedSlots = [], isLoading } = useQuery({
    queryKey: ["booked-slots", date],
    queryFn: () => getBookedSlotsForDate(date),
    staleTime: 30000,
  });

  const availableCount = Math.max(0, timeSlots.length - bookedSlots.length);

  return (
    <div className="glass-card p-6 sm:p-8">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Ganti tanggal
      </button>

      <div className="mb-6">
        <h2 className="font-display text-xl font-bold text-white">Pilih Jam Servis</h2>
        <p className="text-sm text-zinc-500 mt-1 capitalize">
          {dayjs(date).format("dddd, DD MMMM YYYY")}
        </p>
      </div>

      {/* Availability summary */}
      {!isLoading && (
        <div className={cn(
          "flex items-center gap-3 px-4 py-3 rounded-xl mb-6 border",
          availableCount === 0
            ? "bg-red-500/10 border-red-500/20 text-red-400"
            : availableCount <= 3
            ? "bg-yellow-500/10 border-yellow-500/20 text-yellow-400"
            : "bg-green-500/10 border-green-500/20 text-green-400"
        )}>
          {availableCount === 0 ? (
            <XCircle className="w-4 h-4" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          <span className="text-sm font-medium">
            {availableCount === 0
              ? "Semua slot penuh untuk hari ini"
              : `${availableCount} slot tersisa dari ${timeSlots.length}`}
          </span>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-orange-400 animate-spin" />
          <span className="ml-3 text-zinc-400 text-sm">Memuat jadwal...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {timeSlots.map((slot, i) => {
            const isBooked = bookedSlots.includes(slot);
            const isSelected = slot === selectedSlot;

            return (
              <motion.button
                key={slot}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                whileHover={!isBooked ? { scale: 1.02 } : {}}
                whileTap={!isBooked ? { scale: 0.98 } : {}}
                onClick={() => !isBooked && onSelect(slot)}
                disabled={isBooked}
                className={cn(
                  "flex items-center gap-4 p-4 rounded-2xl border transition-all text-left",
                  isSelected
                    ? "bg-orange-500 border-orange-400 shadow-orange-sm"
                    : isBooked
                    ? "bg-white/2 border-white/5 cursor-not-allowed opacity-50"
                    : "bg-white/3 border-white/10 hover:border-orange-500/30 hover:bg-white/5 cursor-pointer"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                  isSelected ? "bg-white/20" : isBooked ? "bg-white/5" : "bg-orange-500/10"
                )}>
                  <Clock className={cn("w-5 h-5", isSelected ? "text-white" : "text-orange-400")} />
                </div>
                <div className="flex-1">
                  <p className={cn("font-semibold text-sm", isSelected ? "text-white" : "text-white")}>
                    {slot}
                  </p>
                  <p className={cn("text-xs mt-0.5", isSelected ? "text-orange-100" : isBooked ? "text-zinc-600" : "text-zinc-500")}>
                    {isBooked ? "Slot sudah terisi" : "1 slot tersedia"}
                  </p>
                </div>
                {isBooked && (
                  <span className="text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-lg font-medium">
                    Penuh
                  </span>
                )}
                {isSelected && (
                  <CheckCircle2 className="w-5 h-5 text-white shrink-0" />
                )}
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
