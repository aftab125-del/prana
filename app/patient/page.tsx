"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, LockKeyhole, Sparkles, UserCheck } from "lucide-react";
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
  } = useVaultSession();
  const { t, lang } = useTranslation();

  const [pin, setPin] = useState("");
  const [displayName, setDisplayName] = useState("Ramesh Kumar");
  const [abhaAddress, setAbhaAddress] = useState("ramesh.rampur@abdm");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
  }, [abhaAddress, busy, createVault, displayName, hasProfile, pin, t.unlock.wrongPin, unlockWithPin]);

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
      setError(
        lang === "hi"
          ? "बायोमेट्रिक जाँच सफल — अब पिन से एन्क्रिप्शन कुंजी खोलें।"
          : "Biometric verified — enter PIN to decrypt local AES key."
      );
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-8 text-center shadow-xs">
        <p className="text-lg font-bold text-[#64748B]">{t.common.loading}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-5">
      <section className="rounded-3xl border-2 border-[#14532D]/15 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#14532D]">
            <LockKeyhole className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#14532D]">
              {hasProfile ? t.unlock.title : t.unlock.createTitle}
            </h1>
            <p className="text-sm font-medium text-[#64748B]">
              {hasProfile ? t.unlock.subtitle : t.unlock.createSubtitle}
            </p>
          </div>
        </div>

        {hasProfile && profile && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FAF8F5] px-4 py-2.5 text-sm font-bold text-[#1E293B]">
            <UserCheck className="h-4 w-4 text-[#14532D]" />
            <span>{profile.displayName}</span>
            <span className="text-xs font-normal text-[#64748B]">
              ({profile.abhaAddress})
            </span>
          </div>
        )}

        {!hasProfile && (
          <div className="mt-4 space-y-3">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={t.unlock.namePlaceholder}
              className="w-full rounded-2xl border-2 border-slate-200 bg-[#FAF8F5] px-4 py-3 text-base font-semibold text-[#1E293B] focus:border-[#14532D] focus:outline-none"
            />
            <input
              type="text"
              value={abhaAddress}
              onChange={(e) => setAbhaAddress(e.target.value)}
              placeholder={t.unlock.abhaPlaceholder}
              className="w-full rounded-2xl border-2 border-slate-200 bg-[#FAF8F5] px-4 py-3 text-base font-semibold text-[#1E293B] focus:border-[#14532D] focus:outline-none"
            />
          </div>
        )}

        <div className="mt-4">
          <VoiceSpeakerButton text={t.unlock.voicePrompt} />
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-bold text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="mt-6">
          <PinPad pin={pin} onChange={setPin} disabled={busy} />
        </div>

        {hasProfile && profile?.webauthnCredentialId && (
          <button
            type="button"
            onClick={handleBiometric}
            className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold text-[#1E293B]"
          >
            <Fingerprint className="h-5 w-5 text-[#14532D]" />
            <span>{t.unlock.biometricBtn}</span>
          </button>
        )}
      </section>

      {/* Instant Hackathon Demo Button */}
      <button
        type="button"
        disabled={busy}
        onClick={handleQuickDemo}
        className="flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-3xl border-2 border-[#D97706] bg-amber-50 px-5 py-3 text-base font-extrabold text-[#92400E] shadow-xs transition hover:bg-amber-100 disabled:opacity-60"
      >
        <Sparkles className="h-5 w-5" />
        <span>{t.unlock.quickDemo} (PIN: 1234)</span>
      </button>
    </div>
  );
}
