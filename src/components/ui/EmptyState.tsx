"use client";

import { motion } from "framer-motion";
import { Calendar, Search, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={cn(
        "flex flex-col items-center justify-center py-16 px-6 text-center",
        className
      )}
    >
      {icon && (
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 border border-white/10">
          <div className="text-zinc-500">{icon}</div>
        </div>
      )}
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      {description && (
        <p className="text-sm text-zinc-500 max-w-sm mb-6">{description}</p>
      )}
      {action && <div>{action}</div>}
    </motion.div>
  );
}

export function NoBookingsState({ onBook }: { onBook?: () => void }) {
  return (
    <EmptyState
      icon={<Calendar className="w-7 h-7" />}
      title="Belum ada booking"
      description="Anda belum memiliki booking aktif. Buat booking sekarang untuk mengamankan jadwal servis Anda."
      action={
        onBook && (
          <button onClick={onBook} className="btn-primary">
            Booking Sekarang
          </button>
        )
      }
    />
  );
}

export function NoSearchResultsState({ query }: { query: string }) {
  return (
    <EmptyState
      icon={<Search className="w-7 h-7" />}
      title="Tidak ada hasil"
      description={`Tidak ada booking yang cocok dengan pencarian "${query}". Coba kata kunci lain.`}
    />
  );
}

export function NoDataState() {
  return (
    <EmptyState
      icon={<Inbox className="w-7 h-7" />}
      title="Tidak ada data"
      description="Belum ada data yang tersedia saat ini."
    />
  );
}
