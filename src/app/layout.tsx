import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pulidor de novela — Taller editorial de narrativa de deslinde",
  description:
    "Taller editorial para escritores de ficción basado en el Manual de estilo literario (v1.0 · Estética de la «narrativa de deslinde»).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-screen bg-pergamino font-sans text-tinta antialiased selection:bg-ambar/80 selection:text-tinta">
        {children}
      </body>
    </html>
  );
}
