import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pulidor de novela — Taller editorial (Manual v1.8)",
  description:
    "Taller editorial para escritores de ficción basado en el Manual de estilo de Moris Polanco (v1.8 · La escritura que conmueve).",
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
