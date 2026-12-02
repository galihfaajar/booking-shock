"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getSlotSettings,
  updateSlotSettings,
  getHolidays,
  addHoliday,
  removeHoliday,
  getWorkshopSettings,
  updateWorkshopSettings,
} from "@/lib/firestore";
import { DEFAULT_TIME_SLOTS, type WorkshopSettings } from "@/types";
import {
  Clock,
  CalendarOff,
  Store,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import dayjs from "dayjs";
import "dayjs/locale/id";

dayjs.locale("id");

const DAYS_OF_WEEK = [
  { value: 0, label: "Minggu" },
  { value: 1, label: "Senin" },
  { value: 2, label: "Selasa" },
  { value: 3, label: "Rabu" },
  { value: 4, label: "Kamis" },
  { value: 5, label: "Jumat" },
  { value: 6, label: "Sabtu" },
];

const DEFAULT_WORKSHOP_SETTINGS: WorkshopSettings = {
  workshopName: "Yonz Suspension",
  whatsappNumber: "089691722483",
  dpAmount: 50000,
  servicePrice: 150000,
  bankName: "BCA",
  bankAccountNumber: "1234567890",
  bankAccountName: "Yonz Suspension",
  operatingDays: "Senin - Sabtu",
  operatingHours: "07:00 - 22:00",
  weeklyHolidays: [],
};

export function AdminSettings() {
  const queryClient = useQueryClient();

  // ---- Slot Settings State ----
  const [slots, setSlots] = useState<string[]>(DEFAULT_TIME_SLOTS);
  const [maxSlotsPerDay, setMaxSlotsPerDay] = useState<number>(DEFAULT_TIME_SLOTS.length);
  const [newSlot, setNewSlot] = useState("");

  // ---- Holiday Form State ----
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayReason, setHolidayReason] = useState("");

  // ---- Workshop Config State ----
  const [workshop, setWorkshop] = useState<WorkshopSettings>(DEFAULT_WORKSHOP_SETTINGS);

  const { data: savedSlotSettings, isLoading: slotsLoading } = useQuery({
    queryKey: ["slot-settings"],
    queryFn: getSlotSettings,
  });

  const { data: holidays = [], isLoading: holidaysLoading } = useQuery({
    queryKey: ["holidays"],
    queryFn: getHolidays,
  });

  const { data: savedWorkshop, isLoading: workshopLoading } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  useEffect(() => {
    if (savedSlotSettings) {
      setSlots(savedSlotSettings.times?.length ? savedSlotSettings.times : DEFAULT_TIME_SLOTS);
      setMaxSlotsPerDay(savedSlotSettings.maxSlotsPerDay || DEFAULT_TIME_SLOTS.length);
    }
  }, [savedSlotSettings]);

  useEffect(() => {
    if (savedWorkshop) {
      setWorkshop({ ...DEFAULT_WORKSHOP_SETTINGS, ...savedWorkshop });
    }
  }, [savedWorkshop]);

  const saveSlotsMutation = useMutation({
    mutationFn: () =>
      updateSlotSettings({
        times: slots,
        maxSlotsPerDay: Number(maxSlotsPerDay) || slots.length,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["slot-settings"] });
      toast.success("Pengaturan slot berhasil disimpan!");
    },
    onError: (err: any) => {
      toast.error(`Gagal menyimpan pengaturan slot: ${err?.message || "Izin ditolak"}`);
    },
  });

  const addHolidayMutation = useMutation({
    mutationFn: () => addHoliday({ date: holidayDate, reason: holidayReason.trim() }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
      setHolidayDate("");
      setHolidayReason("");
      toast.success("Hari libur ditambahkan!");
    },
    onError: (err: any) => {
      toast.error(`Gagal menambah hari libur: ${err?.message || "Izin ditolak"}`);
    },
  });

  const removeHolidayMutation = useMutation({
    mutationFn: (id: string) => removeHoliday(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
      toast.success("Hari libur dihapus.");
    },
    onError: (err: any) => {
      toast.error(`Gagal menghapus hari libur: ${err?.message || "Izin ditolak"}`);
    },
  });

  const saveWorkshopMutation = useMutation({
    mutationFn: (payload?: WorkshopSettings) => updateWorkshopSettings(payload ?? workshop),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workshop-settings"] });
      toast.success("Konfigurasi bengkel berhasil disimpan!");
    },
    onError: (err: any) => {
      toast.error(`Gagal menyimpan konfigurasi: ${err?.message || "Izin ditolak"}`);
    },
  });

  const handleToggleWeeklyHoliday = (dayValue: number) => {
    const current = workshop.weeklyHolidays || [];
    const updatedDays = current.includes(dayValue)
      ? current.filter((d) => d !== dayValue)
      : [...current, dayValue].sort((a, b) => a - b);

    const updatedWorkshop = { ...workshop, weeklyHolidays: updatedDays };
    setWorkshop(updatedWorkshop);
    saveWorkshopMutation.mutate(updatedWorkshop);
  };

  const handleAddSlot = () => {
    const trimmed = newSlot.trim();
    if (!trimmed) {
      toast.error("Masukkan jam slot terlebih dahulu (contoh: 07:00 - 08:30)");
      return;
    }
    if (slots.includes(trimmed)) {
      toast.error("Slot waktu tersebut sudah ada.");
      return;
    }
    const updated = [...slots, trimmed];
    setSlots(updated);
    setMaxSlotsPerDay(updated.length);
    setNewSlot("");
  };

  const handleRemoveSlot = (slotToRemove: string) => {
    if (slots.length <= 1) {
      toast.error("Minimal harus ada 1 slot waktu.");
      return;
    }
    const updated = slots.filter((s) => s !== slotToRemove);
    setSlots(updated);
    setMaxSlotsPerDay(updated.length);
  };

  const handleResetSlots = () => {
    setSlots(DEFAULT_TIME_SLOTS);
    setMaxSlotsPerDay(DEFAULT_TIME_SLOTS.length);
    toast.info("Slot dikembalikan ke default (klik Simpan untuk menerapkan).");
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayDate) {
      toast.error("Pilih tanggal libur terlebih dahulu.");
      return;
    }
    if (!holidayReason.trim()) {
      toast.error("Isi keterangan/alasan hari libur.");
      return;
    }
    if (holidays.some((h) => h.date === holidayDate)) {
      toast.error("Tanggal tersebut sudah ditandai sebagai hari libur.");
      return;
    }
    addHolidayMutation.mutate();
  };

  const sortedHolidays = [...holidays].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      {/* 1. Pengaturan Slot Waktu */}
      <div className="glass-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-orange-400" />
              Pengaturan Slot Waktu
            </h2>
            <p className="text-xs text-zinc-500 mt-1">
              Atur jam servis yang tersedia setiap hari dan batas maksimal slot harian.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetSlots}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-zinc-300 transition-all self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
        </div>

        {slotsLoading ? (
          <div className="flex items-center gap-2 text-xs text-zinc-500 py-4">
            <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
            Memuat pengaturan slot...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {slots.map((slot) => (
                <div
                  key={slot}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/3 border border-white/10"
                >
                  <span className="text-sm font-medium text-white">{slot}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(slot)}
                    title="Hapus slot"
                    className="p-1 rounded-lg hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <input
                type="text"
                value={newSlot}
                onChange={(e) => setNewSlot(e.target.value)}
                placeholder="Tambah slot baru, misal: 22:00 - 23:30"
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="btn-secondary justify-center px-4 py-2.5"
              >
                <Plus className="w-4 h-4" />
                Tambah Slot
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-3 border-t border-white/5">
              <div className="sm:w-56">
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Maksimal Slot per Hari
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={maxSlotsPerDay}
                  onChange={(e) => setMaxSlotsPerDay(Number(e.target.value))}
                  className="input-field"
                />
              </div>
              <button
                type="button"
                onClick={() => saveSlotsMutation.mutate()}
                disabled={saveSlotsMutation.isPending}
                className="btn-primary justify-center px-5 py-2.5"
              >
                {saveSlotsMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Pengaturan Slot
              </button>
            </div>
          </>
        )}
      </div>

      {/* 2. Manajemen Hari Libur */}
      <div className="glass-card p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-white flex items-center gap-2">
            <CalendarOff className="w-4 h-4 text-orange-400" />
            Manajemen Hari Libur
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Atur hari libur rutin mingguan atau tanggal libur tertentu agar tidak dapat dipilih di kalender booking pelanggan.
          </p>
        </div>

        {/* Hari Libur Rutin Mingguan */}
        <div className="p-4 rounded-xl bg-white/3 border border-white/10 space-y-3">
          <div>
            <p className="text-sm font-medium text-white">Hari Libur Rutin (Setiap Minggu)</p>
            <p className="text-xs text-zinc-500 mt-0.5">
              Klik hari untuk menandai bengkel selalu libur di hari tersebut (contoh: setiap hari Jumat).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const isSelected = (workshop.weeklyHolidays || []).includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => handleToggleWeeklyHoliday(day.value)}
                  disabled={saveWorkshopMutation.isPending}
                  className={
                    isSelected
                      ? "px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-500/20 border border-red-500/40 text-red-300 transition-all"
                      : "px-3.5 py-2 rounded-xl text-xs font-medium bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:border-white/20 transition-all"
                  }
                >
                  {day.label} {isSelected ? "✓ Libur" : ""}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleAddHoliday} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="date"
            value={holidayDate}
            onChange={(e) => setHolidayDate(e.target.value)}
            className="input-field"
          />
          <input
            type="text"
            value={holidayReason}
            onChange={(e) => setHolidayReason(e.target.value)}
            placeholder="Keterangan (misal: Libur Lebaran)"
            className="input-field"
          />
          <button
            type="submit"
            disabled={addHolidayMutation.isPending}
            className="btn-primary justify-center py-2.5"
          >
            {addHolidayMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Tambah Hari Libur
          </button>
        </form>

        {holidaysLoading ? (
          <div className="flex items-center gap-2 text-xs text-zinc-500 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
            Memuat daftar hari libur...
          </div>
        ) : sortedHolidays.length === 0 ? (
          <p className="text-xs text-zinc-500 py-2">Belum ada hari libur yang ditambahkan.</p>
        ) : (
          <div className="space-y-2">
            {sortedHolidays.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-white/3 border border-white/10"
              >
                <div>
                  <p className="text-sm font-medium text-white capitalize">
                    {dayjs(h.date).format("dddd, DD MMMM YYYY")}
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">{h.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeHolidayMutation.mutate(h.id)}
                  disabled={removeHolidayMutation.isPending}
                  title="Hapus hari libur"
                  className="p-2 rounded-lg hover:bg-red-500/10 text-zinc-400 hover:text-red-400 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Konfigurasi Bengkel & Pembayaran */}
      <div className="glass-card p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-white flex items-center gap-2">
            <Store className="w-4 h-4 text-orange-400" />
            Konfigurasi Bengkel &amp; Pembayaran
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Informasi operasional bengkel, tarif, dan rekening pembayaran.
          </p>
        </div>

        {workshopLoading ? (
          <div className="flex items-center gap-2 text-xs text-zinc-500 py-4">
            <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
            Memuat konfigurasi bengkel...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Nama Bengkel
                </label>
                <input
                  type="text"
                  value={workshop.workshopName}
                  onChange={(e) => setWorkshop({ ...workshop, workshopName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Nomor WhatsApp Admin
                </label>
                <input
                  type="text"
                  value={workshop.whatsappNumber}
                  onChange={(e) => setWorkshop({ ...workshop, whatsappNumber: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Nominal DP (Rp)
                </label>
                <input
                  type="number"
                  value={workshop.dpAmount}
                  onChange={(e) => setWorkshop({ ...workshop, dpAmount: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Tarif Servis Standar (Rp)
                </label>
                <input
                  type="number"
                  value={workshop.servicePrice}
                  onChange={(e) => setWorkshop({ ...workshop, servicePrice: Number(e.target.value) })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Nama Bank
                </label>
                <input
                  type="text"
                  value={workshop.bankName}
                  onChange={(e) => setWorkshop({ ...workshop, bankName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Nomor Rekening
                </label>
                <input
                  type="text"
                  value={workshop.bankAccountNumber}
                  onChange={(e) => setWorkshop({ ...workshop, bankAccountNumber: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Atas Nama Rekening
                </label>
                <input
                  type="text"
                  value={workshop.bankAccountName}
                  onChange={(e) => setWorkshop({ ...workshop, bankAccountName: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Jam Operasional
                </label>
                <input
                  type="text"
                  value={`${workshop.operatingDays}, ${workshop.operatingHours}`}
                  onChange={(e) => {
                    const [days, ...hours] = e.target.value.split(",");
                    setWorkshop({
                      ...workshop,
                      operatingDays: days?.trim() || "",
                      operatingHours: hours.join(",").trim() || "",
                    });
                  }}
                  placeholder="Senin - Sabtu, 07:00 - 22:00"
                  className="input-field"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => saveWorkshopMutation.mutate(workshop)}
                disabled={saveWorkshopMutation.isPending}
                className="btn-primary justify-center px-5 py-2.5"
              >
                {saveWorkshopMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Konfigurasi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
