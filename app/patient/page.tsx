"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Fingerprint,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
} from "lucide-react";
import { useVaultSession } from "@/lib/vault/session";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { PinPad } from "@/components/PinPad";
import { VoiceSpeakerButton } from "@/components/VoiceSpeakerButton";

export default function PatientUnlockPage() {
  const router = useRouter();
  const {
    hasProfile,
    isLoading,
    isUnlocked,
    profile,
    createVault,
    unlockWithPin,
    unlockWithBiometric,
    importEncryptedBackup,
  } = useVaultSession();
  const { t, lang } = useTranslation();

  const [pin, setPin] = useState("");
  const [displayName, setDisplayName] = useState("Ramesh Kumar");
  const [abhaAddress, setAbhaAddress] = useState("ramesh.rampur@abdm");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isUnlocked) {
      router.replace("/patient/vault");
    }
  }, [isUnlocked, router]);

  useEffect(() => {
    if (pin.length !== 4 || busy) return;
    let cancelled = false;
    (async () => {
      setBusy(true);
      setError(null);
      try {
        if (hasProfile) {
          const ok = await unlockWithPin(pin);
          if (!ok && !cancelled) {
            setError(t.unlock.wrongPin);
            setPin("");
          }
        } else {
          await createVault({
            displayName: displayName.trim() || "Ramesh",
            abhaAddress: abhaAddress.trim() || "ramesh.rampur@abdm",
            pin,
            seedStarter: true,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to unlock vault");
          setPin("");
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    abhaAddress,
    busy,
    createVault,
    displayName,
    hasProfile,
    pin,
    t.unlock.wrongPin,
    unlockWithPin,
  ]);

  const handleQuickDemo = async () => {
    setBusy(true);
    setError(null);
    try {
      await createVault({
        displayName: lang === "hi" ? "रमेश कुमार" : "Ramesh Kumar",
        abhaAddress: "ramesh.rampur@abdm",
        pin: "1234",
        seedStarter: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo setup failed");
    } finally {
      setBusy(false);
    }
  };

  const handleBiometric = async () => {
    const ok = await unlockWithBiometric();
    if (!ok) {
      setError(
        lang === "hi"
          ? "बायोमेट्रिक उपलब्ध नहीं है। कृपया पिन डालें।"
          : "Biometric unavailable. Please enter PIN."
      );
    } else {
      setNotice(
        lang === "hi"
          ? "बायोमेट्रिक जाँच सफल — अब पिन से एन्क्रिप्शन कुंजी खोलें।"
          : "Biometric verified — enter PIN to decrypt local AES key."
      );
    }
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);
    try {
      const text = await file.text();
      await importEncryptedBackup(text);
      setNotice(
        lang === "hi"
          ? "बैकअप फ़ाइल लोड हो गई। अब अपने 4 अंकों के पिन से खोलें।"
          : "Encrypted backup imported. Enter your 4-digit PIN to unlock."
      );
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid backup file");
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-xs">
        <p className="text-lg font-bold text-[#475569]">{t.common.loading}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      {/* Left Context & Quick Actions Panel */}
      <div className="space-y-5 lg:col-span-7">
        <section className="rounded-3xl border-2 border-[#90CAF9] bg-white p-6 shadow-xs lg:p-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#E3F2FD] text-[#0D47A1]">
              <LockKeyhole className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#0D47A1] sm:text-3xl">
                {hasProfile ? t.unlock.title : t.unlock.createTitle}
              </h1>
              <p className="mt-1 text-sm font-medium text-[#475569] sm:text-base">
                {hasProfile ? t.unlock.subtitle : t.unlock.createSubtitle}
              </p>
            </div>
          </div>

          {hasProfile && profile && (
            <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-[#90CAF9] bg-[#E3F2FD] px-4 py-3 text-sm font-bold text-[#0D47A1]">
              <UserCheck className="h-5 w-5 shrink-0 text-[#2196F3]" />
              <span>{profile.displayName}</span>
              <span className="text-xs font-semibold text-[#475569]">
                ({profile.abhaAddress})
              </span>
            </div>
          )}

          {!hasProfile && (
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-extrabold uppercase text-[#475569]">
                  {lang === "hi" ? "आपका नाम" : "Full Name"}
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t.unlock.namePlaceholder}
                  className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-4 py-3 text-base font-semibold text-[#0F172A] focus:border-[#0D47A1] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase text-[#475569]">
                  {lang === "hi" ? "ABHA आईडी" : "ABHA Address"}
                </label>
                <input
                  type="text"
                  value={abhaAddress}
                  onChange={(e) => setAbhaAddress(e.target.value)}
                  placeholder={t.unlock.abhaPlaceholder}
                  className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-4 py-3 text-base font-semibold text-[#0F172A] focus:border-[#0D47A1] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <VoiceSpeakerButton text={t.unlock.voicePrompt} />
            <button
              type="button"
              disabled={busy}
              onClick={handleQuickDemo}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0D47A1] px-4 py-3 text-base font-extrabold text-white shadow-xs transition hover:bg-[#1565C0] disabled:opacity-60"
            >
              <Sparkles className="h-5 w-5 text-[#90CAF9]" />
              <span>{t.unlock.quickDemo} (1234)</span>
            </button>
          </div>
        </section>

        {/* Encrypted Backup Restore & Security Guarantee */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-[#90CAF9]/70 bg-white p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-[#0D47A1]">
              <ShieldCheck className="h-5 w-5 text-[#2196F3]" />
              <span>
                {lang === "hi" ? "जीरो-सर्वर स्टोरेज" : "Local-First Vault"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
              {lang === "hi"
                ? "आपकी रिपोर्ट ब्राउज़र के IndexedDB में AES-256-GCM से बंद रहती हैं। कोई भी क्लाउड सर्वर इसे नहीं पढ़ सकता।"
                : "Records remain encrypted with AES-256-GCM inside your browser. Zero plaintext leaves your device."}
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-3xl border border-[#90CAF9]/70 bg-white p-5">
            <div>
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                <Upload className="h-5 w-5 text-[#2196F3]" />
                <span>
                  {lang === "hi"
                    ? "पुराना बैकअप वापस लाएँ"
                    : "Restore .prana Backup"}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#475569]">
                {lang === "hi"
                  ? "नए फ़ोन या ब्राउज़र पर अपनी एन्क्रिप्टेड फ़ाइल खोलें।"
                  : "Import an encrypted .prana vault file from another device."}
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".prana,.json"
              onChange={handleRestoreBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-3 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#90CAF9] bg-[#E3F2FD]/50 px-3 py-2 text-xs font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
            >
              <Upload className="h-4 w-4" />
              <span>
                {lang === "hi" ? "फ़ाइल चुनें (.prana)" : "Choose Backup File"}
              </span>
            </button>
          </div>
        </section>
      </div>

      {/* Right PIN Pad Card */}
      <section className="rounded-3xl border-2 border-[#90CAF9] bg-white p-6 shadow-xs lg:col-span-5">
        <div className="mb-4 text-center">
          <h2 className="text-lg font-extrabold text-[#0D47A1]">
            {lang === "hi" ? "4 अंकों का पिन" : "4-Digit Security PIN"}
          </h2>
          <p className="text-xs font-medium text-[#475569]">
            {hasProfile
              ? lang === "hi"
                ? "ताला खोलने के लिए पिन दबाएँ"
                : "Tap digits to unlock your locker"
              : lang === "hi"
                ? "नया पिन सेट करने के लिए 4 अंक चुनें"
                : "Choose 4 digits to create your locker"}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-bold text-[#B91C1C]">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 rounded-2xl border border-[#90CAF9] bg-[#E3F2FD] px-4 py-3 text-center text-sm font-bold text-[#0D47A1]">
            {notice}
          </div>
        )}

        <PinPad pin={pin} onChange={setPin} disabled={busy} />

        {hasProfile && profile?.webauthnCredentialId && (
          <button
            type="button"
            onClick={handleBiometric}
            className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#90CAF9] bg-[#E3F2FD]/50 px-4 py-3 text-base font-bold text-[#0D47A1]"
          >
            <Fingerprint className="h-5 w-5 text-[#2196F3]" />
            <span>{t.unlock.biometricBtn}</span>
          </button>
        )}
      </section>
    </div>
  );
}
