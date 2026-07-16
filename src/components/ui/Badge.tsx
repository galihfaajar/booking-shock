"use client";

import { cn } from "@/lib/utils";
import { BookingStatus, PaymentStatus, BOOKING_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/types";

const bookingStatusColors: Record<BookingStatus, string> = {
  pending_payment: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  waiting_verification: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  confirmed: "bg-green-500/10 text-green-400 border border-green-500/20",
  completed: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
  cancelled: "bg-red-500/10 text-red-400 border border-red-500/20",
  no_show: "bg-gray-500/10 text-gray-400 border border-gray-500/20",
  rescheduled: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
};

const paymentStatusColors: Record<PaymentStatus, string> = {
  unpaid: "bg-red-500/10 text-red-400 border border-red-500/20",
  pending: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  verified: "bg-green-500/10 text-green-400 border border-green-500/20",
  rejected: "bg-red-500/10 text-red-400 border border-red-500/20",
};

interface BookingStatusBadgeProps {
  status: BookingStatus;
  className?: string;
}

export function BookingStatusBadge({ status, className }: BookingStatusBadgeProps) {
  return (
    <span className={cn("status-badge", bookingStatusColors[status], className)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {BOOKING_STATUS_LABELS[status]}
    </span>
  );
}

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

export function PaymentStatusBadge({ status, className }: PaymentStatusBadgeProps) {
  return (
    <span className={cn("status-badge", paymentStatusColors[status], className)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}
