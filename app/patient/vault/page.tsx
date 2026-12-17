"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Download,
  DownloadCloud,
  Fingerprint,
  History,
  Lock,
  QrCode,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useVaultSession } from "@/lib/vault/session";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { HealthRecordCard } from "@/components/HealthRecordCard";
import { VoiceSpeakerButton } from "@/components/VoiceSpeakerButton";
import StarBorder from "@/components/reactbits/StarBorder";
import CountUp from "@/components/reactbits/CountUp";
import AnimatedList, { type AnimatedListItem } from "@/components/reactbits/AnimatedList";

export default function PatientVaultPage() {
  const router = useRouter();
  const {
    isUnlocked,
    profile,
    records,
    proofs,
    lockVault,
    fetchFromLabInbox,
    seedStarterReports,
    enrollBiometric,
    exportEncryptedBackup,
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

  const handleExportBackup = async () => {
    const json = await exportEncryptedBackup();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prana-vault-${profile.abhaAddress.split("@")[0]}.prana`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(
      lang === "hi"
        ? "एन्क्रिप्टेड बैकअप फ़ाइल (.prana) डाउनलोड हो गई।"
        : "Encrypted backup file (.prana) downloaded."
    );
  };

  const proofListItems: AnimatedListItem[] = proofs.slice(0, 8).map((p) => ({
    id: p.id,
    icon: <QrCode className="h-4 w-4 text-[#0D47A1]" />,
    title: lang === "hi" ? p.claimLabelHi : p.claimLabelEn,
    description: lang === "hi" ? p.issuerNameHi : p.issuerName,
    meta: new Date(p.createdAt).toLocaleTimeString(
      lang === "hi" ? "hi-IN" : "en-IN",
      { hour: "2-digit", minute: "2-digit" }
    ),
  }));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left Sidebar: Profile, Actions, Backup & Voice */}
      <aside className="space-y-4 lg:col-span-4">
        <section className="rounded-3xl border-2 border-[#90CAF9] bg-white p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold text-[#0D47A1]">
                {t.vault.greeting}, {profile.displayName}
              </h1>
              <p className="mt-0.5 text-sm font-semibold text-[#475569]">
                ABHA: {profile.abhaAddress}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                lockVault();
                router.replace("/patient");
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border-2 border-[#90CAF9] bg-[#E3F2FD]/60 px-3 py-2 text-xs font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
            >
              <Lock className="h-4 w-4" />
              <span>{t.common.lock}</span>
            </button>
          </div>

          <div className="mt-4">
            <VoiceSpeakerButton text={t.vault.voiceSummary} />
          </div>

          <div className="mt-4 space-y-2.5">
            <StarBorder
              as="button"
              type="button"
              onClick={() => router.push("/patient/prove")}
              theme="light"
              color="#90CAF9"
              trailColor="#2196F3"
              backgroundColor="#0D47A1"
              textColor="#FFFFFF"
              radius={16}
              thickness={2}
              className="flex min-h-[58px] w-full items-center justify-center gap-2.5 px-5 text-base font-extrabold shadow-sm"
            >
              <QrCode className="h-5 w-5 text-[#90CAF9]" />
              <span>{t.vault.createProof}</span>
            </StarBorder>

            <button
              type="button"
              disabled={busy}
              onClick={handleFetchInbox}
              className="flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#2196F3] bg-white px-5 py-3 text-base font-extrabold text-[#0D47A1] transition hover:bg-[#E3F2FD] disabled:opacity-60"
            >
              <DownloadCloud className="h-5 w-5 text-[#2196F3]" />
              <span>{t.vault.fetchLab}</span>
            </button>
          </div>
        </section>

        {/* Privacy Assurance Banner */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#90CAF9] bg-[#E3F2FD] p-4 text-sm font-semibold text-[#0D47A1]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#2196F3]" />
          <p>{t.vault.privacyNote}</p>
        </div>

        {/* Vault Security Controls (Backup + Biometric) */}
        <section className="space-y-2.5 rounded-3xl border border-[#90CAF9]/70 bg-white p-4">
          <button
            type="button"
            onClick={handleExportBackup}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-4 py-2 text-sm font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
          >
            <Download className="h-4 w-4 text-[#2196F3]" />
            <span>
              {lang === "hi"
                ? "एन्क्रिप्टेड बैकअप सेव करें (.prana)"
                : "Export Encrypted Backup (.prana)"}
            </span>
          </button>

          {!profile.webauthnCredentialId && (
            <button
              type="button"
              onClick={handleBiometricEnroll}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#90CAF9]/70 bg-white px-4 py-2 text-sm font-bold text-[#475569] hover:bg-[#E3F2FD]/40"
            >
              <Fingerprint className="h-4 w-4 text-[#2196F3]" />
              <span>
                {lang === "hi"
                  ? "फ़िंगरप्रिंट जल्दी अनलॉक जोड़ें"
                  : "Enable Fingerprint Quick Check"}
              </span>
            </button>
          )}
        </section>
      </aside>

      {/* Main Content: Health Cards Grid + Saved Proof History */}
      <div className="space-y-6 lg:col-span-8">
        {statusMsg && (
          <div className="rounded-2xl border border-[#90CAF9] bg-[#E3F2FD] px-4 py-3 text-sm font-bold text-[#0D47A1]">
            {statusMsg}
          </div>
        )}

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[#0D47A1]">
              {lang === "hi" ? "मेरी सुरक्षित रिपोर्ट" : "Encrypted Lab Records"} (
              <CountUp to={records.length} duration={0.6} trigger="load" />)
            </h2>
          </div>

          {records.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-[#90CAF9] bg-white p-8 text-center">
              <p className="text-base font-semibold text-[#475569]">
                {t.vault.noRecords}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleLoadStarter}
                className="mt-4 inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-[#2196F3] px-5 py-3 text-base font-extrabold text-white shadow-xs"
              >
                <Sparkles className="h-5 w-5" />
                <span>{t.vault.loadStarter}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {records.map((rec) => (
                <HealthRecordCard key={rec.id} record={rec} />
              ))}
            </div>
          )}
        </section>

        {/* Saved Proof Passes History (React Bits AnimatedList) */}
        <section className="rounded-3xl border border-[#90CAF9]/70 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-base font-extrabold text-[#0D47A1]">
              <History className="h-5 w-5 text-[#2196F3]" />
              <span>
                {lang === "hi" ? "बनाई गई सुरक्षित पर्चियाँ" : "Saved Safe Passes"} (
                <CountUp to={proofs.length} duration={0.6} trigger="load" />)
              </span>
            </div>
            {proofs.length > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2196F3]">
                <span>{lang === "hi" ? "खोलने के लिए चुनें" : "Tap to open"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>

          {proofs.length === 0 ? (
            <p className="text-sm text-[#475569]">
              {lang === "hi"
                ? "अभी कोई QR पर्ची नहीं बनी है। 'सुरक्षित सबूत बनाएँ' दबाएँ।"
                : "No QR passes generated yet. Click Create Safe Proof to make one."}
            </p>
          ) : (
            <AnimatedList
              items={proofListItems}
              theme="light"
              accentColor="#2196F3"
              frame={false}
              showGradients={false}
              maxHeight={280}
              onItemSelect={(item) => {
                if (typeof item !== "string" && item.id) {
                  router.push(`/patient/share/${item.id}`);
                }
              }}
            />
          )}
        </section>
      </div>
    </div>
  );
}
