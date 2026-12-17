"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FlaskConical, Home, ShieldCheck, Stethoscope, Wifi, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { PranaLogo } from "./PranaLogo";
import { LanguageToggle } from "./LanguageToggle";
import { useTranslation } from "@/lib/i18n/useTranslation";
import Dock from "@/components/reactbits/Dock";

export function RoleNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const [online, setOnline] = useState(true);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const links = [
    { href: "/", label: t.nav.home, icon: Home, active: pathname === "/" },
    {
      href: "/patient",
      label: t.nav.patient,
      icon: ShieldCheck,
      active: pathname.startsWith("/patient"),
    },
    {
      href: "/clinic",
      label: t.nav.clinic,
      icon: Stethoscope,
      active: pathname.startsWith("/clinic"),
    },
    {
      href: "/lab",
      label: t.nav.lab,
      icon: FlaskConical,
      active: pathname.startsWith("/lab"),
    },
  ];

  const dockItems = links.map((item) => {
    const Icon = item.icon;
    return {
      icon: <Icon className="h-5 w-5" />,
      label: item.label,
      active: item.active,
      onClick: () => router.push(item.href),
    };
  });

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#90CAF9]/60 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <PranaLogo size={38} />
            <div className="min-w-0">
              <div className="truncate text-lg font-extrabold leading-tight text-[#0D47A1]">
                {t.appName}
              </div>
              <div className="hidden truncate text-xs font-medium text-[#475569] sm:block">
                {t.appTagline}
              </div>
            </div>
          </Link>

          {/* Desktop Inline Navigation */}
          <nav className="hidden items-center gap-1.5 lg:flex">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                    item.active
                      ? "bg-[#0D47A1] text-white shadow-xs"
                      : "border border-[#90CAF9]/70 bg-[#E3F2FD]/45 text-[#0D47A1] hover:bg-[#E3F2FD]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                online
                  ? "border border-[#90CAF9] bg-[#E3F2FD] text-[#0D47A1]"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {online ? (
                <Wifi className="h-3.5 w-3.5 text-[#2196F3]" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {online ? t.common.online : t.common.offline}
              </span>
            </span>
            <LanguageToggle />
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Floating App Dock (React Bits Dock) */}
      <div className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:hidden">
        <Dock
          items={dockItems}
          theme="light"
          accentColor="#2196F3"
          baseItemSize={46}
          magnification={54}
          panelHeight={60}
          showLabels={false}
          showIndicators={true}
          className="border border-[#90CAF9] shadow-lg"
        />
      </div>
    </>
  );
}
