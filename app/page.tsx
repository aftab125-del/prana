"use client";

import Link from "next/link";
import {
  ArrowRight,
  FlaskConical,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { VoiceSpeakerButton } from "@/components/VoiceSpeakerButton";

export default function HomePage() {
  const { t, lang } = useTranslation();

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {/* Hero Card */}
      <section className="rounded-3xl border-2 border-[#14532D]/20 bg-white p-6 shadow-xs">
        <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-extrabold text-[#14532D]">
          <LockKeyhole className="h-3.5 w-3.5" />
          <span>ABDM + Zero-Knowledge Locker</span>
        </div>

        <h1 className="mt-3 text-3xl font-extrabold leading-tight text-[#14532D]">
          {t.home.heroTitle}
        </h1>
        <p className="mt-2 text-base font-medium leading-relaxed text-[#475569]">
          {t.home.heroSubtitle}
        </p>

        <div className="mt-4">
          <VoiceSpeakerButton text={t.home.voiceSummary} />
        </div>
      </section>

      {/* Primary Action: Patient Locker */}
      <Link
        href="/patient"
        className="flex min-h-[96px] items-center justify-between gap-4 rounded-3xl bg-[#14532D] p-5 text-white shadow-md transition hover:bg-[#166534] active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <ShieldCheck className="h-8 w-8 text-emerald-200" />
          </div>
          <div>
            <div className="text-xl font-extrabold">{t.home.patientBtn}</div>
            <div className="mt-0.5 text-sm text-emerald-100">{t.home.patientDesc}</div>
          </div>
        </div>
        <ArrowRight className="h-6 w-6 shrink-0" />
      </Link>

      {/* Secondary Action: Clinic Verifier */}
      <Link
        href="/clinic"
        className="flex min-h-[88px] items-center justify-between gap-4 rounded-3xl border-2 border-[#312E81]/25 bg-white p-5 text-[#1E293B] shadow-xs transition hover:border-[#312E81] active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81]">
            <Stethoscope className="h-7 w-7" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-[#312E81]">
              {t.home.clinicBtn}
            </div>
            <div className="mt-0.5 text-sm text-[#64748B]">{t.home.clinicDesc}</div>
          </div>
        </div>
        <QrCode className="h-6 w-6 shrink-0 text-[#312E81]" />
      </Link>

      {/* Simulator Action: ABDM Lab HIP */}
      <Link
        href="/lab"
        className="flex min-h-[88px] items-center justify-between gap-4 rounded-3xl border-2 border-amber-300 bg-amber-50/70 p-5 text-[#1E293B] shadow-xs transition hover:border-[#D97706] active:scale-[0.99]"
      >
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#D97706] text-white">
            <FlaskConical className="h-7 w-7" />
          </div>
          <div>
            <div className="text-lg font-extrabold text-[#92400E]">
              {t.home.labBtn}
            </div>
            <div className="mt-0.5 text-sm text-amber-900/80">{t.home.labDesc}</div>
          </div>
        </div>
        <ArrowRight className="h-6 w-6 shrink-0 text-[#92400E]" />
      </Link>

      {/* 3-Step Visual Explainer */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-[#FAF8F5] p-3">
            <FlaskConical className="mx-auto h-6 w-6 text-[#D97706]" />
            <div className="mt-2 text-xs font-bold text-[#1E293B]">
              {lang === "hi" ? "1. लैब से रिपोर्ट" : "1. Lab Report"}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF8F5] p-3">
            <LockKeyhole className="mx-auto h-6 w-6 text-[#14532D]" />
            <div className="mt-2 text-xs font-bold text-[#1E293B]">
              {lang === "hi" ? "2. फ़ोन में ताला" : "2. Phone Lock"}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FAF8F5] p-3">
            <QrCode className="mx-auto h-6 w-6 text-[#312E81]" />
            <div className="mt-2 text-xs font-bold text-[#1E293B]">
              {lang === "hi" ? "3. सुरक्षित QR" : "3. Safe QR"}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
