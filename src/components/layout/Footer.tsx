"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Zap, MapPin, Phone, Share2, Clock } from "lucide-react";
import { getWorkshopSettings } from "@/lib/firestore";
import { formatWhatsAppNumber } from "@/lib/utils";

export default function Footer() {
  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const workshopName = workshop?.workshopName || "Yonz Suspension";
  const adminWa = formatWhatsAppNumber(workshop?.whatsappNumber || "089691722483");
  const operatingDays = workshop?.operatingDays || "Senin - Sabtu";
  const operatingHours = workshop?.operatingHours || "07:00 - 22:00";

  return (
    <footer className="border-t border-white/5 bg-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-gradient flex items-center justify-center">
                <Zap className="w-4 h-4 text-white fill-white" />
              </div>
              <span className="font-display font-bold text-white text-lg">
                Yonz<span className="text-orange-500">Suspension</span>
              </span>
            </div>
            <p className="text-zinc-500 text-sm leading-relaxed max-w-xs">
              Bengkel spesialis shockbreaker motor terpercaya. Booking mudah, 
              servis profesional, hasil terjamin.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://instagram.com/bengkelpakyono"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-orange-400 hover:border-orange-500/30 transition-all"
              >
                <Share2 className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${adminWa}?text=${encodeURIComponent(`Halo ${workshopName}, saya ingin bertanya tentang servis shockbreaker motor saya.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-orange-400 hover:border-orange-500/30 transition-all"
              >
                <Phone className="w-4 h-4" />
              </a>
              <a
                href="https://maps.app.goo.gl/gpFdmZq8FhZz97rF9?g_st=ic"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-orange-400 hover:border-orange-500/30 transition-all"
              >
                <MapPin className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Links */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white">Navigasi</h4>
            <ul className="space-y-2.5">
              {[
                { href: "/", label: "Beranda" },
                { href: "/booking", label: "Booking Sekarang" },
                { href: "/jadwal", label: "Jadwal Tersedia" },
                { href: "/#cara-kerja", label: "Cara Kerja" },
                { href: "/#faq", label: "FAQ" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-zinc-500 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Info */}
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white">Informasi</h4>
            <div className="space-y-3">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-white">Jam Operasional</p>
                  <p className="text-xs text-zinc-500">{operatingDays}</p>
                  <p className="text-xs text-zinc-500">{operatingHours}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-white">Lokasi Bengkel</p>
                  <p className="text-xs text-zinc-500">Bengkel Pak Yono</p>
                  <a
                    href="https://maps.app.goo.gl/gpFdmZq8FhZz97rF9?g_st=ic"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-orange-400 hover:text-orange-300 transition-colors"
                  >
                    Lihat di Google Maps →
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-white">WhatsApp</p>
                  <a
                    href={`https://wa.me/${adminWa}?text=${encodeURIComponent(`Halo ${workshopName}, saya ingin bertanya tentang servis shockbreaker motor saya.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-orange-400 hover:text-orange-300 transition-colors"
                  >
                    Chat via WhatsApp →
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-zinc-600">
            © 2026 {workshopName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span className="text-xs text-zinc-600">Follow us:</span>
            <span className="text-xs font-medium text-orange-400">
              @bengkelpakyono
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
