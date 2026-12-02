"use client";

import { useRef } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion, useScroll, useTransform } from "framer-motion";
import { getSlotSettings, getWorkshopSettings } from "@/lib/firestore";
import { formatWhatsAppNumber } from "@/lib/utils";
import {
  ArrowRight,
  CheckCircle2,
  CalendarDays,
  CreditCard,
  Wrench,
  Clock,
  Shield,
  Star,
  ChevronDown,
  Zap,
  MapPin,
  Phone,
  AlertCircle,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.12 } },
};

const faqs = [
  {
    q: "Apakah bisa membatalkan booking?",
    a: "Bisa, namun DP sebesar Rp50.000 akan hangus. Pembatalan hanya bisa dilakukan sebelum hari H.",
  },
  {
    q: "Apakah DP bisa dikembalikan?",
    a: "DP tidak dapat dikembalikan jika customer membatalkan booking atau tidak datang sesuai jadwal yang telah dipilih.",
  },
  {
    q: "Bagaimana jika saya terlambat?",
    a: "Jika terlambat lebih dari 30 menit tanpa konfirmasi, slot bisa dianggap hangus. Segera hubungi kami via WhatsApp jika ada kendala.",
  },
  {
    q: "Bagaimana jika bengkel libur?",
    a: "Kami akan menginformasikan jadwal libur jauh-jauh hari. Booking pada tanggal libur tidak akan tersedia di sistem.",
  },
  {
    q: "Bisakah melakukan reschedule?",
    a: "Bisa, reschedule dapat dilakukan maksimal H-1 sebelum jadwal servis. Pada hari H, reschedule tidak dapat dilakukan.",
  },
];

export default function HomePage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef });
  const heroY = useTransform(scrollYProgress, [0, 1], [0, 100]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  const { data: slotSettings } = useQuery({
    queryKey: ["slot-settings"],
    queryFn: getSlotSettings,
  });

  const { data: workshop } = useQuery({
    queryKey: ["workshop-settings"],
    queryFn: getWorkshopSettings,
  });

  const maxSlotsPerDay = slotSettings?.maxSlotsPerDay || 10;
  const dpFormatted = `Rp${(workshop?.dpAmount ?? 50000).toLocaleString("id-ID")}`;
  const adminWa = formatWhatsAppNumber(workshop?.whatsappNumber || "089691722483");
  const workshopName = workshop?.workshopName || "Yonz Suspension";

  return (
    <div className="min-h-screen bg-zinc-950 animated-gradient">
      <Navbar />

      {/* HERO SECTION */}
      <section
        ref={heroRef}
        className="relative min-h-[100dvh] flex flex-col items-center justify-center pt-24 pb-16"
      >
        {/* Background effects */}
        <div className="absolute inset-0 hero-gradient" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-orange-500/5 blur-3xl" />
        <div className="absolute top-1/3 left-1/4 w-72 h-72 rounded-full bg-orange-600/10 blur-3xl animate-pulse-slow" />
        
        {/* Grid pattern */}
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)`,
            backgroundSize: "50px 50px",
          }}
        />

        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 text-center"
        >
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="inline-flex items-center gap-2 mb-8 px-4 py-2 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-sm font-medium"
          >
            <Zap className="w-3.5 h-3.5 fill-orange-400" />
            Sistem booking digital pertama bengkel shockbreaker motor
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-5xl sm:text-6xl md:text-7xl font-bold text-white leading-tight tracking-tight mb-6"
          >
            Booking Servis{" "}
            <span className="orange-gradient-text">Shockbreaker</span>
            <br />
            Tanpa Perlu{" "}
            <span className="relative">
              <span className="text-white">Menginap</span>
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.8, delay: 0.9 }}
                className="absolute bottom-1 left-0 right-0 h-1 bg-orange-gradient origin-left rounded-full"
              />
            </span>{" "}
            di Bengkel.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Pesan jadwal servis hanya dalam beberapa menit. Pilih tanggal, pilih jam, 
            bayar DP, lalu datang sesuai jadwal — tanpa perlu antre sejak dini hari.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/booking" className="btn-primary text-base px-8 py-4 group">
              Booking Sekarang
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="/jadwal" className="btn-secondary text-base px-8 py-4">
              <CalendarDays className="w-5 h-5" />
              Lihat Jadwal
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="mt-16 flex flex-wrap items-center justify-center gap-8 sm:gap-12"
          >
            {[
              { label: "Customer Puas", value: "500+" },
              { label: "Slot Per Hari", value: String(maxSlotsPerDay) },
              { label: "Rating Pelanggan", value: "4.9★" },
              { label: "Tahun Pengalaman", value: "8+" },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl font-bold text-white font-display">{stat.value}</div>
                <div className="text-xs text-zinc-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-zinc-600"
        >
          <span className="text-xs">Scroll ke bawah</span>
          <motion.div animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.5 }}>
            <ChevronDown className="w-5 h-5" />
          </motion.div>
        </motion.div>
      </section>


      <section id="cara-kerja" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-16"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold mb-4 uppercase tracking-wider">
              Cara Kerja
            </span>
            <h2 className="section-title mb-4">Booking dalam 4 Langkah Mudah</h2>
            <p className="section-subtitle mx-auto text-center">
              Tidak perlu datang jam 4 pagi lagi. Booking cukup dari HP dalam hitungan menit.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: "01",
                icon: <CalendarDays className="w-6 h-6" />,
                title: "Pilih Jadwal",
                desc: `Pilih tanggal dan jam yang tersedia. Maksimal 30 hari ke depan dengan ${maxSlotsPerDay} slot per hari.`,
              },
              {
                step: "02",
                icon: <CreditCard className="w-6 h-6" />,
                title: "Bayar DP",
                desc: `Bayar DP ${dpFormatted} via QRIS, Transfer Bank, atau E-Wallet untuk mengunci slot Anda.`,
              },
              {
                step: "03",
                icon: <CheckCircle2 className="w-6 h-6" />,
                title: "Booking Aktif",
                desc: "Admin verifikasi pembayaran dan booking Anda langsung aktif. Dapat nomor booking.",
              },
              {
                step: "04",
                icon: <Wrench className="w-6 h-6" />,
                title: "Servis Motor",
                desc: "Datang ke bengkel sesuai jadwal yang dipilih. Tidak perlu antre, langsung dilayani.",
              },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.12 }}
                className="relative"
              >
                {/* Connector line */}
                {idx < 3 && (
                  <div className="hidden lg:block absolute top-10 left-full w-full h-px bg-gradient-to-r from-white/10 to-transparent z-10 ml-4" />
                )}
                <div className="glass-card p-6 h-full hover:border-orange-500/20 transition-all group">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 group-hover:bg-orange-500/20 transition-colors">
                      {item.icon}
                    </div>
                    <span className="text-4xl font-bold text-white/5 font-display select-none">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-semibold text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-zinc-500 leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-orange-500/3 to-transparent" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold mb-4 uppercase tracking-wider">
                Kenapa YonzSuspension?
              </span>
              <h2 className="section-title mb-6">
                Sistem Booking yang{" "}
                <span className="orange-gradient-text">Benar-benar Bekerja</span>
              </h2>
              <div className="space-y-5">
                {[
                  {
                    icon: <Clock className="w-5 h-5" />,
                    title: "Slot Terbatas, Anti Overload",
                    desc: `Hanya ${maxSlotsPerDay} slot per hari, dijamin mekanik fokus melayani Anda tanpa terburu-buru.`,
                  },
                  {
                    icon: <Shield className="w-5 h-5" />,
                    title: "Booking Aman dengan DP",
                    desc: `DP ${dpFormatted} menjamin slot Anda tidak diambil orang lain dan customer serius.`,
                  },
                  {
                    icon: <CalendarDays className="w-5 h-5" />,
                    title: "Reschedule Fleksibel",
                    desc: "Rencana berubah? Reschedule bisa dilakukan hingga H-1 tanpa biaya tambahan.",
                  },
                  {
                    icon: <CheckCircle2 className="w-5 h-5" />,
                    title: "Notifikasi Real-time",
                    desc: "Dapat notifikasi instan saat booking aktif, diverifikasi, atau ada perubahan jadwal.",
                  },
                ].map((feat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.1 }}
                    className="flex gap-4"
                  >
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 shrink-0">
                      {feat.icon}
                    </div>
                    <div>
                      <h4 className="font-semibold text-white text-sm mb-1">{feat.title}</h4>
                      <p className="text-sm text-zinc-500 leading-relaxed">{feat.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="relative"
            >
              {/* Booking Card Preview */}
              <div className="glass-card p-6 border-orange-500/10 shadow-orange">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="font-semibold text-white text-sm">Booking Anda</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">#YNZ-2025-0842</p>
                  </div>
                  <span className="status-badge bg-green-500/10 text-green-400 border border-green-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                    Dikonfirmasi
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-5">
                  {[
                    { label: "Tanggal", value: "Kamis, 15 Jul 2025" },
                    { label: "Jam", value: "10:00 - 11:30" },
                    { label: "Motor", value: "Honda PCX 160" },
                    { label: "Status DP", value: "Terverifikasi" },
                  ].map((item) => (
                    <div key={item.label} className="bg-white/3 rounded-xl p-3 border border-white/5">
                      <p className="text-xs text-zinc-500 mb-1">{item.label}</p>
                      <p className="text-sm font-medium text-white">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-orange-500/10 rounded-xl p-3 border border-orange-500/20">
                  <p className="text-xs text-orange-400 font-medium">Keluhan:</p>
                  <p className="text-sm text-zinc-300 mt-1">Shock belakang bocor, perlu penggantian seal</p>
                </div>
              </div>

              {/* Floating badge */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                className="absolute -top-4 -right-4 glass-card p-3 border-green-500/20"
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  <span className="text-xs text-green-400 font-medium">Slot tersedia hari ini</span>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SLOT TIME SCHEDULE */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold mb-4 uppercase tracking-wider">
              Jam Operasional
            </span>
            <h2 className="section-title mb-4">10 Slot Tersedia Setiap Hari</h2>
            <p className="section-subtitle mx-auto text-center">
              Setiap slot hanya diisi 1 customer. Bebas memilih slot yang sesuai dengan jadwal Anda.
            </p>
          </motion.div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 max-w-3xl mx-auto">
            {[
              "07:00 - 08:30",
              "08:30 - 10:00",
              "10:00 - 11:30",
              "11:30 - 13:00",
              "13:00 - 14:30",
              "14:30 - 16:00",
              "16:00 - 17:30",
              "17:30 - 19:00",
              "19:00 - 20:30",
              "20:30 - 22:00",
            ].map((time, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="glass-card p-3 text-center hover:border-orange-500/30 transition-all cursor-default"
              >
                <Clock className="w-4 h-4 text-orange-400 mx-auto mb-1.5" />
                <p className="text-xs font-medium text-white">{time.split(" - ")[0]}</p>
                <p className="text-xs text-zinc-500">{time.split(" - ")[1]}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold mb-4 uppercase tracking-wider">
              FAQ
            </span>
            <h2 className="section-title mb-4">Pertanyaan yang Sering Ditanyakan</h2>
          </motion.div>

          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <motion.details
                key={i}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="glass-card group cursor-pointer"
              >
                <summary className="flex items-center justify-between p-5 list-none cursor-pointer">
                  <span className="font-medium text-white text-sm pr-4">{faq.q}</span>
                  <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-5 pb-5">
                  <p className="text-sm text-zinc-400 leading-relaxed">{faq.a}</p>
                </div>
              </motion.details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass-card p-12 border-orange-500/10 shadow-orange relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-orange-500/5 via-transparent to-transparent" />
            <div className="relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-orange-gradient mx-auto mb-6 flex items-center justify-center shadow-orange">
                <Zap className="w-8 h-8 text-white fill-white" />
              </div>
              <h2 className="font-display text-4xl font-bold text-white mb-4">
                Siap Booking Sekarang?
              </h2>
              <p className="text-zinc-400 mb-8 max-w-lg mx-auto">
                Slot terbatas hanya {maxSlotsPerDay} per hari. Jangan sampai kehabisan — amankan jadwal servis motor Anda sekarang.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/booking" className="btn-primary text-base px-8 py-4 group">
                  Booking Sekarang
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href={`https://wa.me/${adminWa}?text=${encodeURIComponent(`Halo ${workshopName}, saya ingin bertanya tentang jadwal servis shockbreaker.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary text-base px-8 py-4"
                >
                  <Phone className="w-5 h-5" />
                  Hubungi via WhatsApp
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
