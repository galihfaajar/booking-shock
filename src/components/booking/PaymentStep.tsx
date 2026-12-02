"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ArrowLeft, Upload, Loader2, CreditCard,
  Smartphone, Building2, CheckCircle2, X, Download
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createBooking, getWorkshopSettings, checkSlotAvailability } from "@/lib/firestore";
import { useAuth } from "@/contexts/AuthContext";
import type { BookingData } from "@/app/booking/page";
import dayjs from "dayjs";

interface PaymentStepProps {
  bookingData: BookingData;
  onSuccess: (bookingId: string, bookingNumber: string) => void;
  onBack: () => void;
}

const paymentMethods = [
  {
    id: "qris" as const,
    label: "QRIS",
    desc: "Scan QR via aplikasi apapun",
    icon: Smartphone,
  },
  {
    id: "transfer" as const,
    label: "Transfer Bank",
    desc: "BCA, Mandiri, BNI, BRI",
    icon: Building2,
  },
  {
    id: "ewallet" as const,
    label: "E-Wallet",
    desc: "GoPay, OVO, Dana, ShopeePay",
    icon: CreditCard,
  },
];

export function PaymentStep({ bookingData, onSuccess, onBack }: PaymentStepProps) {
  const { user } = useAuth();
  const [selectedMethod, setSelectedMethod] = useState<"qris" | "transfer" | "ewallet">("qris");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const dpFormatted = `Rp${(workshop?.dpAmount ?? 50000).toLocaleString("id-ID")}`;
  const bankName = workshop?.bankName || "BCA";
  const bankAccountNumber = workshop?.bankAccountNumber || "1234567890";
  const bankAccountName = workshop?.bankAccountName || "Yonz Suspension";
  const ewalletNumber = workshop?.whatsappNumber || "089691722483";

  const generateBookingNumber = () => {
    const date = dayjs().format("YYMMDD");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `YNZ-${date}-${rand}`;
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const isAvailable = await checkSlotAvailability(
        bookingData.date || "",
        bookingData.timeSlot || ""
      );
      if (!isAvailable) {
        toast.error("Maaf, slot jam ini baru saja dipesan orang lain. Silakan pilih jam lain.");
        return;
      }

      const bookingNumber = generateBookingNumber();
      const bookingId = await createBooking({
        userId: user?.uid,
        customerName: bookingData.customerName || "",
        phone: bookingData.phone || "",
        motorType: bookingData.motorType || "",
        ...(bookingData.motorTypeCustom ? { motorTypeCustom: bookingData.motorTypeCustom } : {}),
        ...(bookingData.plateNumber ? { plateNumber: bookingData.plateNumber } : {}),
        complaint: "",
        date: bookingData.date || "",
        timeSlot: bookingData.timeSlot || "",
        bookingStatus: "waiting_verification",
        paymentStatus: "pending",
        paymentMethod: selectedMethod,
        bookingNumber,
      });

      toast.success("Booking berhasil dibuat!");
      onSuccess(bookingId, bookingNumber);
    } catch (err: any) {
      const errorMsg = err?.message || "Gagal membuat booking. Coba lagi.";
      toast.error(`Gagal membuat booking: ${errorMsg}`);
      console.error("Booking creation error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card p-6 sm:p-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </button>

        <div className="mb-6">
          <h2 className="font-display text-xl font-bold text-white">Pembayaran DP</h2>
          <p className="text-sm text-zinc-500 mt-1">
            Bayar DP {dpFormatted} untuk mengunci slot booking Anda
          </p>
        </div>

        {/* Summary */}
        <div className="bg-white/3 rounded-2xl p-4 border border-white/5 mb-6 space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-3">Ringkasan Booking</h3>
          {[
            { label: "Nama", value: bookingData.customerName },
            { label: "Tanggal", value: dayjs(bookingData.date).format("dddd, DD MMMM YYYY") },
            { label: "Jam", value: bookingData.timeSlot },
            { label: "Motor", value: bookingData.motorType },
          ].map((item) => (
            <div key={item.label} className="flex justify-between text-sm">
              <span className="text-zinc-500">{item.label}</span>
              <span className="text-white font-medium capitalize">{item.value}</span>
            </div>
          ))}
          <div className="pt-2 mt-2 border-t border-white/5 flex justify-between">
            <span className="text-sm font-semibold text-white">Total DP</span>
            <span className="font-bold text-orange-400 text-lg">Rp50.000</span>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="mb-6">
          <p className="text-sm font-medium text-zinc-300 mb-3">Metode Pembayaran</p>
          <div className="grid grid-cols-3 gap-3">
            {paymentMethods.map((method) => {
              const Icon = method.icon;
              return (
                <button
                  key={method.id}
                  onClick={() => setSelectedMethod(method.id)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-2xl border text-center transition-all",
                    selectedMethod === method.id
                      ? "border-orange-500/50 bg-orange-500/10"
                      : "border-white/10 bg-white/3 hover:border-white/20"
                  )}
                >
                  <Icon className={cn("w-5 h-5", selectedMethod === method.id ? "text-orange-400" : "text-zinc-500")} />
                  <div>
                    <p className={cn("text-xs font-semibold", selectedMethod === method.id ? "text-orange-300" : "text-zinc-400")}>
                      {method.label}
                    </p>
                    <p className="text-xs text-zinc-600 mt-0.5 hidden sm:block">{method.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Payment Info */}
        <div className="bg-orange-500/5 border border-orange-500/20 rounded-2xl p-5 mb-6">
          <p className="text-sm font-semibold text-orange-300 mb-3">
            {selectedMethod === "qris" && "Scan QRIS Berikut"}
            {selectedMethod === "transfer" && "Transfer ke Rekening Berikut"}
            {selectedMethod === "ewallet" && "Transfer E-Wallet ke"}
          </p>
          {selectedMethod === "qris" && (
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <div className="bg-white rounded-2xl p-2.5 w-56 sm:w-60 shrink-0 shadow-lg overflow-hidden">
                <Image
                  src="/images/qris.jpg"
                  alt="QRIS Galih Fajar - Yonz Suspension"
                  width={721}
                  height={1024}
                  className="w-full h-auto rounded-xl"
                  priority
                />
              </div>
              <div className="space-y-2.5 text-sm text-center sm:text-left">
                <div>
                  <p className="text-xs text-zinc-500">Nama Merchant</p>
                  <p className="text-white font-semibold">GALIH FAJAR</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">NMID</p>
                  <p className="text-white font-mono text-xs">ID1026587373790</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Nominal DP</p>
                  <p className="text-orange-400 font-bold">{dpFormatted}</p>
                </div>
                <a
                  href="/images/qris.jpg"
                  download="QRIS-Yonz-Suspension.jpg"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-white transition-colors mt-1"
                >
                  <Download className="w-3.5 h-3.5 text-orange-400" />
                  Simpan Gambar QRIS
                </a>
              </div>
            </div>
          )}
          {selectedMethod === "transfer" && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Bank</span>
                <span className="text-white font-mono font-semibold">{bankName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">No. Rekening</span>
                <span className="text-white font-mono font-semibold">{bankAccountNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Atas Nama</span>
                <span className="text-white font-semibold">{bankAccountName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Jumlah</span>
                <span className="text-orange-400 font-bold">{dpFormatted}</span>
              </div>
            </div>
          )}
          {selectedMethod === "ewallet" && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-500">Nomor</span>
                <span className="text-white font-mono font-semibold">{ewalletNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Atas Nama</span>
                <span className="text-white font-semibold">{bankAccountName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Jumlah</span>
                <span className="text-orange-400 font-bold">{dpFormatted}</span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-4 mb-6 text-sm text-blue-300">
          <p className="font-semibold mb-1">Penting!</p>
          <p className="text-zinc-400">
            Setelah klik <strong>Konfirmasi Booking</strong>, Anda wajib mengirimkan bukti transfer 
            melalui WhatsApp admin agar jadwal Anda segera kami setujui.
          </p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="btn-primary w-full justify-center py-3.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Memproses Booking...
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Konfirmasi Booking
            </>
          )}
        </button>
      </div>
    </div>
  );
}
