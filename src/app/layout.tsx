import type { Metadata } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import "./globals.css";

const aeonik = localFont({
  variable: "--font-aeonik",
  display: "swap",
  src: [
    {
      path: "../fonts/Aeonik-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/Aeonik-Regular.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../fonts/Aeonik-Bold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../fonts/Aeonik-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
});

export const metadata: Metadata = {
  title: {
    default: "OurQuiz — Platform Bank Soal Adaptif",
    template: "%s | OurQuiz",
  },
  description:
    "Platform bank soal adaptif berbasis web dengan Adaptive Learning real-time, Remedial System, Proactive Overview Report, dan konten eksklusif mitra pendidik.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${aeonik.variable} dark`}>
      <body className={aeonik.className}>
        {children}
        <Toaster
          theme="dark"
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#10182b",
              border: "1px solid rgba(34, 211, 238, 0.25)",
              color: "#f1f5f9",
              fontFamily: "var(--font-sans)",
            },
          }}
        />
      </body>
    </html>
  );
}
