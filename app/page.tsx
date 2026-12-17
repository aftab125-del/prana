"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
import BlurText from "@/components/reactbits/BlurText";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import StarBorder from "@/components/reactbits/StarBorder";
import GlassIcons from "@/components/reactbits/GlassIcons";

export default function HomePage() {
  const { t, lang } = useTranslation();
  const router = useRouter();

  const glassPillars = [
    {
      icon: <LockKeyhole className="h-6 w-6" />,
      label: lang === "hi" ? "फ़ोन ताला" : "Device Vault",
      color: "#0D47A1",
      onClick: () => router.push("/patient"),
    },
    {
      icon: <QrCode className="h-6 w-6" />,
      label: lang === "hi" ? "सुरक्षित QR" : "ZK Safe QR",
      color: "#2196F3",
      onClick: () => router.push("/clinic"),
    },
    {
      icon: <FlaskConical className="h-6 w-6" />,
      label: lang === "hi" ? "ABDM लैब" : "ABDM Lab",
      color: "#1565C0",
      onClick: () => router.push("/lab"),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Web + Mobile Hero Grid */}
      <section className="grid grid-cols-1 gap-6 rounded-3xl border-2 border-[#90CAF9] bg-white p-6 shadow-xs lg:grid-cols-12 lg:items-center lg:p-8">
        <div className="space-y-4 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#90CAF9] bg-[#E3F2FD] px-3.5 py-1.5 text-xs font-extrabold text-[#0D47A1]">
            <LockKeyhole className="h-3.5 w-3.5 text-[#2196F3]" />
            <span>ABDM FHIR R4 + Groth16 Zero-Knowledge Locker</span>
          </div>

          <h1 className="text-3xl font-extrabold leading-tight text-[#0D47A1] sm:text-4xl">
            <BlurText
              text={t.home.heroTitle}
              animateBy="words"
              effect="focus"
              trigger="load"
              delay={55}
              color="#0D47A1"
            />
          </h1>
          <p className="max-w-2xl text-base font-medium leading-relaxed text-[#475569] sm:text-lg">
            {t.home.heroSubtitle}
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <StarBorder
              as="button"
              type="button"
              onClick={() => router.push("/patient")}
              theme="light"
              color="#90CAF9"
              trailColor="#2196F3"
              backgroundColor="#0D47A1"
              textColor="#FFFFFF"
              radius={16}
              thickness={2}
              className="min-h-[54px] px-6 text-base font-extrabold shadow-sm"
            >
              <ShieldCheck className="h-5 w-5 text-[#90CAF9]" />
              <span>{t.home.patientBtn}</span>
              <ArrowRight className="h-5 w-5" />
            </StarBorder>
            <div className="sm:w-56">
              <VoiceSpeakerButton text={t.home.voiceSummary} />
            </div>
          </div>
        </div>

        {/* Visual 3-Step Flow + GlassIcons Panel */}
        <div className="space-y-4 rounded-3xl border border-[#90CAF9] bg-[#E3F2FD]/65 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0D47A1]">
              {lang === "hi" ? "यह कैसे काम करता है" : "How Prana Works"}
            </div>
            <GlassIcons
              items={glassPillars}
              size={44}
              gap={10}
              columns={3}
              theme="light"
              tint="#2196F3"
              iconColor="#FFFFFF"
              labels="none"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3.5 rounded-2xl border border-[#90CAF9]/70 bg-white p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E3F2FD] text-[#0D47A1]">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#0F172A]">
                  {lang === "hi"
                    ? "1. लैब से प्रमाणित रिपोर्ट"
                    : "1. Lab Issues Signed FHIR Report"}
                </div>
                <div className="text-xs text-[#475569]">
                  {lang === "hi"
                    ? "ABDM लैब EdDSA डिजिटल मुहर के साथ रिपोर्ट भेजती है"
                    : "ABDM HIP signs DiagnosticReportLab via BabyJubJub EdDSA"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-[#90CAF9]/70 bg-white p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2196F3] text-white">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#0F172A]">
                  {lang === "hi"
                    ? "2. आपके फ़ोन में एन्क्रिप्टेड ताला"
                    : "2. Locked On Your Device Only"}
                </div>
                <div className="text-xs text-[#475569]">
                  {lang === "hi"
                    ? "AES-256-GCM और 4 अंकों के पिन से सुरक्षित"
                    : "Encrypted locally with AES-256-GCM & 4-digit PIN"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-[#90CAF9]/70 bg-white p-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0D47A1] text-white">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[#0F172A]">
                  {lang === "hi"
                    ? "3. केवल ज़रूरी सबूत का QR"
                    : "3. Share Zero-Knowledge QR Pass"}
                </div>
                <div className="text-xs text-[#475569]">
                  {lang === "hi"
                    ? "बिना इतिहास दिखाए क्लिनिक में ऑफ़लाइन जाँच"
                    : "Clinics verify offline with zero raw history exposed"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Web Portal Grid (SpotlightCard) */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Link href="/patient" className="block h-full">
          <SpotlightCard
            theme="dark"
            spotlightColor="#90CAF9"
            intensity={0.22}
            className="flex h-full flex-col justify-between !bg-[#0D47A1] !p-6 text-white transition hover:!bg-[#1565C0]"
          >
            <div>
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-white/15">
                <ShieldCheck className="h-7 w-7 text-[#90CAF9]" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold">{t.home.patientBtn}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E3F2FD]">
                {t.home.patientDesc}
              </p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#90CAF9]">
              <span>{lang === "hi" ? "लॉकर खोलें" : "Open Locker"}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </SpotlightCard>
        </Link>

        <Link href="/clinic" className="block h-full">
          <SpotlightCard
            theme="light"
            spotlightColor="#2196F3"
            intensity={0.18}
            className="flex h-full flex-col justify-between border-2 border-[#2196F3] !p-6 text-[#0F172A]"
          >
            <div>
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#E3F2FD] text-[#0D47A1]">
                <Stethoscope className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-[#0D47A1]">
                {t.home.clinicBtn}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                {t.home.clinicDesc}
              </p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#2196F3]">
              <span>{lang === "hi" ? "स्कैनर खोलें" : "Open Verifier"}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </SpotlightCard>
        </Link>

        <Link href="/lab" className="block h-full">
          <SpotlightCard
            theme="light"
            spotlightColor="#90CAF9"
            intensity={0.22}
            className="flex h-full flex-col justify-between border-2 border-[#90CAF9] !bg-[#E3F2FD]/65 !p-6 text-[#0F172A]"
          >
            <div>
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#2196F3] text-white">
                <FlaskConical className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-[#0D47A1]">
                {t.home.labBtn}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">
                {t.home.labDesc}
              </p>
            </div>
            <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#0D47A1]">
              <span>{lang === "hi" ? "रिपोर्ट भेजें" : "Issue FHIR Report"}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </SpotlightCard>
        </Link>
      </section>

      {/* Bottom Trust & Architecture Highlights */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl border border-[#90CAF9]/70 bg-white p-4">
          <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-[#0D47A1]" />
          <div>
            <div className="text-sm font-extrabold text-[#0F172A]">
              {lang === "hi" ? "फ़ोन पर ही ZK प्रमाण" : "On-Device Groth16 Proofs"}
            </div>
            <p className="mt-0.5 text-xs text-[#475569]">
              {lang === "hi"
                ? "बिना किसी सर्वर को डेटा भेजे 2 सेकंड में प्रमाण बनता है।"
                : "Generated inside a browser Web Worker in under 2 seconds."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-[#90CAF9]/70 bg-white p-4">
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#2196F3]" />
          <div>
            <div className="text-sm font-extrabold text-[#0F172A]">
              {lang === "hi" ? "ऑफ़लाइन गाँव सहायता" : "Offline Village Verification"}
            </div>
            <p className="mt-0.5 text-xs text-[#475569]">
              {lang === "hi"
                ? "बिना इंटरनेट वाले स्वास्थ्य केंद्रों पर भी QR तुरंत सत्यापित होता है।"
                : "Compressed QR codes verify without internet or server lookups."}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-[#90CAF9]/70 bg-white p-4">
          <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-[#0D47A1]" />
          <div>
            <div className="text-sm font-extrabold text-[#0F172A]">
              {lang === "hi" ? "ABDM FHIR R4 मानक" : "ABDM & NRCeS Compliant"}
            </div>
            <p className="mt-0.5 text-xs text-[#475569]">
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
