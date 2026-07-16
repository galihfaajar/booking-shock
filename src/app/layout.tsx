import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "sonner";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "YonzSuspension – Booking Servis Shockbreaker Motor Online",
  description:
    "Booking jadwal servis shockbreaker motor dengan mudah. Pilih tanggal, pilih jam, bayar DP, lalu datang sesuai jadwal. Tanpa perlu antre dari dini hari.",
  keywords: [
    "booking shockbreaker",
    "servis shockbreaker motor",
    "bengkel shockbreaker",
    "YonzSuspension",
    "booking bengkel online",
  ],
  authors: [{ name: "YonzSuspension" }],
  openGraph: {
    title: "YonzSuspension – Booking Servis Shockbreaker Motor Online",
    description:
      "Booking jadwal servis shockbreaker motor dengan mudah. Tanpa perlu antre dari dini hari.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body className={inter.className}>
        <QueryProvider>
          <AuthProvider>
            {children}
            <Toaster
              position="top-right"
              toastOptions={{
                style: {
                  background: "#18181b",
                  border: "1px solid rgba(255,255,255,0.08)",
                  color: "#ffffff",
                  borderRadius: "12px",
                },
              }}
            />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
