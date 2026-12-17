"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DownloadCloud,
  Fingerprint,
  Lock,
  QrCode,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useVaultSession } from "@/lib/vault/session";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { HealthRecordCard } from "@/components/HealthRecordCard";
import { VoiceSpeakerButton } from "@/components/VoiceSpeakerButton";

export default function PatientVaultPage() {
  const router = useRouter();
  const {
    isUnlocked,
    profile,
    records,
    lockVault,
    fetchFromLabInbox,
    seedStarterReports,
    enrollBiometric,
  } = useVaultSession();
  const { t, lang } = useTranslation();

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isUnlocked) {
      router.replace("/patient");
    }
  }, [isUnlocked, router]);

  useEffect(() => {
    if (!isUnlocked) return;
    // Automatically check lab inbox on open
    fetchFromLabInbox().catch(() => {});
  }, [fetchFromLabInbox, isUnlocked]);

  if (!isUnlocked || !profile) {
    return null;
  }

  const handleFetchInbox = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const count = await fetchFromLabInbox();
      setStatusMsg(
        count > 0
          ? lang === "hi"
            ? `${count} नई लैब रिपोर्ट आपके लॉकर में सुरक्षित सेव हो गईं।`
            : `${count} new lab report(s) encrypted and saved in your lock.`
          : lang === "hi"
            ? "लैब इनबॉक्स में कोई नई रिपोर्ट नहीं मिली।"
            : "No new reports waiting in lab inbox."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLoadStarter = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const count = await seedStarterReports();
      setStatusMsg(
        lang === "hi"
          ? `${count} नमूना रिपोर्ट सेव की गईं।`
          : `${count} sample reports loaded.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleBiometricEnroll = async () => {
    const ok = await enrollBiometric();
    setStatusMsg(
      ok
        ? lang === "hi"
          ? "फ़िंगरप्रिंट लॉक जुड़ गया।"
          : "Biometric credential enrolled."
        : lang === "hi"
          ? "इस ब्राउज़र पर बायोमेट्रिक समर्थित नहीं है।"
          : "Biometric passkey unavailable on this device."
    );
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {/* Patient Header */}
      <section className="rounded-3xl border-2 border-[#14532D]/15 bg-white p-5 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#14532D]">
              {t.vault.greeting}, {profile.displayName}
            </h1>
            <p className="mt-0.5 text-sm font-semibold text-[#64748B]">
              ABHA: {profile.abhaAddress}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              lockVault();
              router.replace("/patient");
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-bold text-[#1E293B] hover:bg-slate-100"
          >
            <Lock className="h-4 w-4" />
            <span>{t.common.lock}</span>
          </button>
        </div>

        <div className="mt-4">
          <VoiceSpeakerButton text={t.vault.voiceSummary} />
        </div>
      </section>

      {/* Primary Action Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href="/patient/prove"
          className="flex min-h-[68px] items-center justify-center gap-3 rounded-3xl bg-[#14532D] px-5 py-4 text-lg font-extrabold text-white shadow-md transition hover:bg-[#166534] active:scale-[0.99]"
        >
          <QrCode className="h-6 w-6" />
          <span>{t.vault.createProof}</span>
        </Link>

        <button
          type="button"
          disabled={busy}
          onClick={handleFetchInbox}
          className="flex min-h-[68px] items-center justify-center gap-3 rounded-3xl border-2 border-[#14532D] bg-white px-5 py-4 text-lg font-extrabold text-[#14532D] shadow-xs transition hover:bg-[#ECFDF5] disabled:opacity-60"
        >
          <DownloadCloud className="h-6 w-6" />
          <span>{t.vault.fetchLab}</span>
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-2xl border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-sm font-bold text-[#14532D]">
          {statusMsg}
        </div>
      )}

      {/* Privacy Assurance Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-950">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" />
        <p>{t.vault.privacyNote}</p>
      </div>

      {/* Health Cards List */}
      <section className="space-y-3">
        {records.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-base font-semibold text-[#64748B]">
              {t.vault.noRecords}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={handleLoadStarter}
              className="mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#D97706] px-5 py-3 text-base font-extrabold text-white shadow-xs"
            >
              <Sparkles className="h-5 w-5" />
              <span>{t.vault.loadStarter}</span>
            </button>
          </div>
        ) : (
          records.map((rec) => <HealthRecordCard key={rec.id} record={rec} />)
        )}
      </section>

      {!profile.webauthnCredentialId && (
        <button
          type="button"
          onClick={handleBiometricEnroll}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#64748B] hover:bg-slate-50"
        >
          <Fingerprint className="h-4 w-4 text-[#14532D]" />
          <span>
            {lang === "hi"
              ? "फ़िंगरप्रिंट जल्दी अनलॉक जोड़ें"
              : "Enable Fingerprint Quick Check"}
          </span>
        </button>
      )}
    </div>
  );
}
