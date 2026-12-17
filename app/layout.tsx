import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/useTranslation";
import { VaultSessionProvider } from "@/lib/vault/session";
import { RoleNav } from "@/components/RoleNav";
import { AppShellWrapper } from "@/components/AppShellWrapper";

const notoSans = Noto_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-noto-sans",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-noto-devanagari",
});

export const metadata: Metadata = {
  title: "Prana (प्राण) — ABDM Zero-Knowledge Health Locker",
  description:
    "Patient-controlled interoperable ABDM Health Locker with Zero-Knowledge Proofs. Share the proof, not your past.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0D47A1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="hi"
      className={`${notoSans.variable} ${notoDevanagari.variable}`}
    >
      <body className="min-h-screen bg-[#F2F8FE] text-[#0F172A] antialiased">
        <LanguageProvider>
          <VaultSessionProvider>
            <AppShellWrapper>
              <RoleNav />
              <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 md:pb-16 lg:px-8">
                {children}
              </main>
            </AppShellWrapper>
          </VaultSessionProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
