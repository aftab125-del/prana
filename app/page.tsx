"use client";

import Link from "next/link";
import {
  ArrowRight,
  Cpu,
  FlaskConical,
  LockKeyhole,
  QrCode,
  ShieldCheck,
  Stethoscope,
  WifiOff,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { VoiceSpeakerButton } from "@/components/VoiceSpeakerButton";

export default function HomePage() {
  const { t, lang } = useTranslation();

  return (
    <div className="space-y-8">
      {/* Web + Mobile Hero Grid */}
      <section className="grid grid-cols-1 gap-6 rounded-3xl border-2 border-[#14532D]/15 bg-white p-6 shadow-xs lg:grid-cols-12 lg:items-center lg:p-8">
        <div className="space-y-4 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-extrabold text-[#14532D]">
            <LockKeyhole className="h-3.5 w-3.5" />
            <span>ABDM FHIR R4 + Groth16 Zero-Knowledge Locker</span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight text-[#14532D] sm:text-4xl">
            {t.home.heroTitle}
          </h1>
          <p className="max-w-2xl text-base font-medium leading-relaxed text-[#475569] sm:text-lg">
            {t.home.heroSubtitle}
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <Link
              href="/patient"
              className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl bg-[#14532D] px-6 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-[#166534]"
            >
              <ShieldCheck className="h-5 w-5" />
              <span>{t.home.patientBtn}</span>
              <ArrowRight className="h-5 w-5" />
            </Link>
            <div className="sm:w-56">
              <VoiceSpeakerButton text={t.home.voiceSummary} />
            </div>
          </div>
        </div>

        {/* Visual 3-Step Flow Panel */}
        <div className="rounded-3xl border border-slate-200 bg-[#FAF8F5] p-5 lg:col-span-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#64748B]">
            {lang === "hi" ? "यह कैसे काम करता है" : "How Prana Works"}
          </div>
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#92400E]">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#1E293B]">
                  {lang === "hi"
                    ? "1. लैब से प्रमाणित रिपोर्ट"
                    : "1. Lab Issues Signed FHIR Report"}
                </div>
                <div className="text-xs text-[#64748B]">
                  {lang === "hi"
                    ? "ABDM लैब EdDSA डिजिटल मुहर के साथ रिपोर्ट भेजती है"
                    : "ABDM HIP signs DiagnosticReportLab via BabyJubJub EdDSA"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#14532D]">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#1E293B]">
                  {lang === "hi"
                    ? "2. आपके फ़ोन में एन्क्रिप्टेड ताला"
                    : "2. Locked On Your Device Only"}
                </div>
                <div className="text-xs text-[#64748B]">
                  {lang === "hi"
                    ? "AES-256-GCM और 4 अंकों के पिन से सुरक्षित"
                    : "Encrypted locally with AES-256-GCM & 4-digit PIN"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#312E81]">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#1E293B]">
                  {lang === "hi"
                    ? "3. केवल ज़रूरी सबूत का QR"
                    : "3. Share Zero-Knowledge QR Pass"}
                </div>
                <div className="text-xs text-[#64748B]">
                  {lang === "hi"
                    ? "बिना इतिहास दिखाए क्लिनिक में ऑफ़लाइन जाँच"
                    : "Clinics verify offline with zero raw history exposed"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Web Portal Grid (Stacks on Mobile) */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Link
          href="/patient"
          className="flex flex-col justify-between rounded-3xl bg-[#14532D] p-6 text-white shadow-md transition hover:bg-[#166534]"
        >
          <div>
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-white/15">
              <ShieldCheck className="h-7 w-7 text-emerald-200" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold">{t.home.patientBtn}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-emerald-100">
              {t.home.patientDesc}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-200">
            <span>{lang === "hi" ? "लॉकर खोलें" : "Open Locker"}</span>
            <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          href="/clinic"
          className="flex flex-col justify-between rounded-3xl border-2 border-[#312E81]/25 bg-white p-6 text-[#1E293B] shadow-xs transition hover:border-[#312E81]"
        >
          <div>
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81]">
              <Stethoscope className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-[#312E81]">
              {t.home.clinicBtn}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
              {t.home.clinicDesc}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#312E81]">
            <span>{lang === "hi" ? "स्कैनर खोलें" : "Open Verifier"}</span>
            <ArrowRight className="h-4 w-4" />
          </div>
        </Link>

        <Link
          href="/lab"
          className="flex flex-col justify-between rounded-3xl border-2 border-amber-300 bg-amber-50/70 p-6 text-[#1E293B] shadow-xs transition hover:border-[#D97706]"
        >
          <div>
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#D97706] text-white">
              <FlaskConical className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-[#92400E]">
              {t.home.labBtn}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-900/80">
              {t.home.labDesc}
            </p>
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#92400E]">
            <span>{lang === "hi" ? "रिपोर्ट भेजें" : "Issue FHIR Report"}</span>
            <ArrowRight className="h-4 w-4" />
          </div>
        </Link>
      </section>

      {/* Bottom Trust & Architecture Highlights */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[#14532D]" />
          <div>
            <div className="text-sm font-extrabold text-[#1E293B]">
              {lang === "hi" ? "फ़ोन पर ही ZK प्रमाण" : "On-Device Groth16 Proofs"}
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {lang === "hi"
                ? "बिना किसी सर्वर को डेटा भेजे 2 सेकंड में प्रमाण बनता है।"
                : "Generated inside a browser Web Worker in under 2 seconds."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
          <div>
            <div className="text-sm font-extrabold text-[#1E293B]">
              {lang === "hi" ? "ऑफ़लाइन गाँव सहायता" : "Offline Village Verification"}
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {lang === "hi"
                ? "बिना इंटरनेट वाले स्वास्थ्य केंद्रों पर भी QR तुरंत सत्यापित होता है।"
                : "Compressed QR codes verify without internet or server lookups."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-[#312E81]" />
          <div>
            <div className="text-sm font-extrabold text-[#1E293B]">
              {lang === "hi" ? "ABDM FHIR R4 मानक" : "ABDM & NRCeS Compliant"}
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {lang === "hi"
                ? "मानक DiagnosticReportLab और ABHA के अनुरूप।"
                : "Built on DiagnosticReportLab bundles with EdDSA attestations."}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
