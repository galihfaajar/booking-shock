"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays, Clock, Bike, CreditCard,
  CheckCircle2, ArrowLeft, ArrowRight, Zap, AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import dayjs from "dayjs";
import "dayjs/locale/id";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { BookingCalendar } from "@/components/booking/BookingCalendar";
import { SlotPicker } from "@/components/booking/SlotPicker";
import { BookingForm } from "@/components/booking/BookingForm";
import { PaymentStep } from "@/components/booking/PaymentStep";
import { BookingSuccess } from "@/components/booking/BookingSuccess";

dayjs.locale("id");

const STEPS = [
  { id: 1, label: "Pilih Tanggal", icon: CalendarDays },
  { id: 2, label: "Pilih Jam", icon: Clock },
  { id: 3, label: "Data Motor", icon: Bike },
  { id: 4, label: "Pembayaran", icon: CreditCard },
];

export interface BookingData {
  date: string;
  timeSlot: string;
  customerName: string;
  phone: string;
  motorType: string;
  motorTypeCustom?: string;
  plateNumber?: string;
  bookingNumber?: string;
  paymentMethod: "qris" | "transfer" | "ewallet";
  paymentProof?: File;
}

function BookingPageContent() {
  const searchParams = useSearchParams();
  const initialDateParam = searchParams.get("date");
  const isValidInitialDate =
    !!initialDateParam &&
    dayjs(initialDateParam, "YYYY-MM-DD", true).isValid() &&
    !dayjs(initialDateParam).isBefore(dayjs(), "day");

  const [currentStep, setCurrentStep] = useState(isValidInitialDate ? 2 : 1);
  const [bookingData, setBookingData] = useState<Partial<BookingData>>(
    isValidInitialDate ? { date: initialDateParam! } : {}
  );
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (isValidInitialDate && initialDateParam) {
      setBookingData((p) => ({ ...p, date: initialDateParam }));
      setCurrentStep(2);
    }
  }, [initialDateParam, isValidInitialDate]);

  const goNext = () => setCurrentStep((s) => Math.min(s + 1, 4));
  const goPrev = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const handleDateSelect = (date: string) => {
    setBookingData((p) => ({ ...p, date }));
    goNext();
  };

  const handleSlotSelect = (slot: string) => {
    setBookingData((p) => ({ ...p, timeSlot: slot }));
    goNext();
  };

  const handleFormSubmit = (data: Partial<BookingData>) => {
    setBookingData((p) => ({ ...p, ...data }));
    goNext();
  };

  const handlePaymentSuccess = (id: string, bookingNumber: string) => {
    setBookingId(id);
    setBookingData((p) => ({ ...p, bookingNumber }));
    setIsSuccess(true);
  };

  if (isSuccess && bookingId) {
    return <BookingSuccess bookingId={bookingId} bookingData={bookingData as BookingData} />;
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />

      <div className="pt-24 pb-16 px-4 sm:px-6 max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium">
            <Zap className="w-3.5 h-3.5 fill-orange-400" />
            Booking Online
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
            Booking Jadwal Servis
          </h1>
          <p className="text-zinc-400">
            Lengkapi langkah-langkah berikut untuk mengamankan slot servis Anda.
          </p>
        </motion.div>

        {/* Step Indicator */}
        <div className="flex items-center justify-center mb-10">
          <div className="flex items-center gap-0">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isDone = currentStep > step.id;
              return (
                <div key={step.id} className="flex items-center">
                  <motion.div
                    animate={{
                      backgroundColor: isDone
                        ? "rgba(249,115,22,1)"
                        : isActive
                        ? "rgba(249,115,22,0.15)"
                        : "rgba(255,255,255,0.05)",
                      borderColor: isDone || isActive
                        ? "rgba(249,115,22,0.5)"
                        : "rgba(255,255,255,0.1)",
                    }}
                    className="flex flex-col items-center gap-1.5 border rounded-2xl px-4 py-3 transition-all"
                  >
                    <Icon
                      className={`w-4 h-4 ${isDone ? "text-white" : isActive ? "text-orange-400" : "text-zinc-600"}`}
                    />
                    <span
                      className={`text-xs font-medium hidden sm:block ${
                        isDone ? "text-white" : isActive ? "text-orange-400" : "text-zinc-600"
                      }`}
                    >
                      {step.label}
                    </span>
                  </motion.div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`h-px w-8 sm:w-12 ${
                        currentStep > step.id ? "bg-orange-500" : "bg-white/10"
                      } transition-colors duration-300`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {currentStep === 1 && (
              <BookingCalendar
                selectedDate={bookingData.date}
                onSelect={handleDateSelect}
              />
            )}
            {currentStep === 2 && bookingData.date && (
              <SlotPicker
                date={bookingData.date}
                selectedSlot={bookingData.timeSlot}
                onSelect={handleSlotSelect}
                onBack={goPrev}
              />
            )}
            {currentStep === 3 && (
              <BookingForm
                initialData={bookingData}
                onSubmit={handleFormSubmit}
                onBack={goPrev}
              />
            )}
            {currentStep === 4 && (
              <PaymentStep
                bookingData={bookingData as BookingData}
                onSuccess={handlePaymentSuccess}
                onBack={goPrev}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <Footer />
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense>
      <BookingPageContent />
    </Suspense>
  );
}
