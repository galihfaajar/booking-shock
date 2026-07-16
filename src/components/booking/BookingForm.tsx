"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Bike, User, Phone, FileText, Hash } from "lucide-react";
import { MOTOR_TYPES } from "@/types";
import { cn } from "@/lib/utils";
import type { BookingData } from "@/app/booking/page";

const schema = z.object({
  customerName: z.string().min(3, "Nama minimal 3 karakter"),
  phone: z.string().min(10, "Nomor WhatsApp tidak valid").max(15),
  motorType: z.string().min(1, "Pilih jenis motor"),
  motorTypeCustom: z.string().optional(),
  plateNumber: z.string().optional(),
  complaint: z.string().min(10, "Keluhan minimal 10 karakter"),
});

type FormValues = z.infer<typeof schema>;

interface BookingFormProps {
  initialData: Partial<BookingData>;
  onSubmit: (data: Partial<BookingData>) => void;
  onBack: () => void;
}

export function BookingForm({ initialData, onSubmit, onBack }: BookingFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerName: initialData.customerName || "",
      phone: initialData.phone || "",
      motorType: initialData.motorType || "",
      motorTypeCustom: initialData.motorTypeCustom || "",
      plateNumber: initialData.plateNumber || "",
      complaint: initialData.complaint || "",
    },
  });

  const selectedMotor = watch("motorType");
  const isOther = selectedMotor === "Lainnya";

  const handleFormSubmit = (values: FormValues) => {
    onSubmit({
      customerName: values.customerName,
      phone: values.phone,
      motorType: isOther ? values.motorTypeCustom || "Lainnya" : values.motorType,
      motorTypeCustom: values.motorTypeCustom,
      plateNumber: values.plateNumber,
      complaint: values.complaint,
    });
  };

  return (
    <div className="glass-card p-6 sm:p-8">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" /> Kembali
      </button>

      <div className="mb-6">
        <h2 className="font-display text-xl font-bold text-white">Data Kendaraan</h2>
        <p className="text-sm text-zinc-500 mt-1">Isi informasi lengkap untuk booking Anda</p>
      </div>

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            <User className="w-3.5 h-3.5 inline mr-1.5 text-orange-400" />
            Nama Lengkap <span className="text-red-400">*</span>
          </label>
          <input
            {...register("customerName")}
            placeholder="Masukkan nama lengkap Anda"
            className={cn("input-field", errors.customerName && "border-red-500/50 focus:ring-red-500/30")}
          />
          {errors.customerName && (
            <p className="text-xs text-red-400 mt-1">{errors.customerName.message}</p>
          )}
        </div>

        {/* Phone */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            <Phone className="w-3.5 h-3.5 inline mr-1.5 text-orange-400" />
            Nomor WhatsApp <span className="text-red-400">*</span>
          </label>
          <input
            {...register("phone")}
            placeholder="Contoh: 081234567890"
            className={cn("input-field", errors.phone && "border-red-500/50")}
          />
          {errors.phone && (
            <p className="text-xs text-red-400 mt-1">{errors.phone.message}</p>
          )}
        </div>

        {/* Motor Type */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            <Bike className="w-3.5 h-3.5 inline mr-1.5 text-orange-400" />
            Jenis Motor <span className="text-red-400">*</span>
          </label>
          <select
            {...register("motorType")}
            className={cn("input-field", errors.motorType && "border-red-500/50")}
          >
            <option value="" disabled className="bg-zinc-900">Pilih jenis motor</option>
            {MOTOR_TYPES.map((m) => (
              <option key={m} value={m} className="bg-zinc-900">{m}</option>
            ))}
          </select>
          {errors.motorType && (
            <p className="text-xs text-red-400 mt-1">{errors.motorType.message}</p>
          )}
        </div>

        {/* Custom Motor */}
        {isOther && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">
              Jenis Motor Lainnya <span className="text-red-400">*</span>
            </label>
            <input
              {...register("motorTypeCustom")}
              placeholder="Contoh: Honda Vario 125"
              className="input-field"
            />
          </motion.div>
        )}

        {/* Plate Number */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            <Hash className="w-3.5 h-3.5 inline mr-1.5 text-orange-400" />
            Nomor Polisi{" "}
            <span className="text-zinc-600 text-xs">(Opsional)</span>
          </label>
          <input
            {...register("plateNumber")}
            placeholder="Contoh: B 1234 XYZ"
            className="input-field"
          />
        </div>

        {/* Complaint */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-1.5">
            <FileText className="w-3.5 h-3.5 inline mr-1.5 text-orange-400" />
            Keluhan Shockbreaker <span className="text-red-400">*</span>
          </label>
          <textarea
            {...register("complaint")}
            rows={4}
            placeholder="Contoh: Shock depan bunyi saat melewati jalan berlubang, terasa keras..."
            className={cn("input-field resize-none", errors.complaint && "border-red-500/50")}
          />
          {errors.complaint && (
            <p className="text-xs text-red-400 mt-1">{errors.complaint.message}</p>
          )}
          <p className="text-xs text-zinc-600 mt-1">Deskripsikan keluhan dengan jelas agar mekanik dapat mempersiapkan servis</p>
        </div>

        <button type="submit" className="btn-primary w-full justify-center py-3.5">
          Lanjut ke Pembayaran
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
