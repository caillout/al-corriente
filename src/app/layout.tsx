import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "https://al-corriente-theta.vercel.app"),
  applicationName: "Al Corriente",
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: "Al Corriente",
    title: "Al Corriente · Tus abonos se cobran solos por CoDi",
    description: "El negocio y su cliente ven la misma cuenta. Cada abono es un CoDi con folio bancario. Sin intereses.",
  },
  title: {
    default: "Al Corriente · Tus abonos se cobran solos por CoDi",
    template: "%s · Al Corriente",
  },
  description:
    "La libreta de abonos que comparten el negocio y el cliente. Cada abono es un CoDi con rastro bancario, así que el saldo deja de discutirse. Al Corriente no presta, no retiene dinero y no cobra intereses.",
};

export const viewport: Viewport = {
  themeColor: "#027a48",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
