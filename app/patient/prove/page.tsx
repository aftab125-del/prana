"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Droplets,
  EyeOff,
  Loader2,
  ShieldCheck,
  Syringe,
} from "lucide-react";
import { useVaultSession } from "@/lib/vault/session";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { VoiceSpeakerButton } from "@/components/VoiceSpeakerButton";
import { generateProofInWorker } from "@/lib/zk/proverClient";
import { encodeProofToQrString } from "@/lib/zk/qrCodec";
import { db } from "@/lib/vault/db";
import type { CircuitId, CompactPranaProofPayload } from "@/lib/zk/types";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import Stepper, { Step } from "@/components/reactbits/Stepper";
import DecryptedText from "@/components/reactbits/DecryptedText";

export default function PatientProvePage() {
  const router = useRouter();
  const { isUnlocked, records, refreshProofs } = useVaultSession();
  const { t, lang } = useTranslation();

  const [busyCircuit, setBusyCircuit] = useState<CircuitId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isUnlocked) {
      router.replace("/patient");
    }
  }, [isUnlocked, router]);

  if (!isUnlocked) return null;

  const generateProofFor = async (circuitId: CircuitId) => {
    setError(null);
    const matchingRecord = records.find((r) => r.claimSchema === circuitId);
    if (!matchingRecord) {
      setError(
        lang === "hi"
          ? "आपके लॉकर में इस जांच की लैब रिपोर्ट नहीं मिली।"
          : "No signed lab record found in your locker for this check."
      );
      return;
    }

    setBusyCircuit(circuitId);
    try {
      const att = matchingRecord.attestation;
      const minIssuedAt = att.issuedAt - 86400 * 365;
      const verifierNonce = String(Math.floor(100000 + Math.random() * 900000));

      let inputs: Record<string, string | number>;
      let claimLabelEn = "";
      let claimLabelHi = "";
      let hiddenLabelEn = "";
      let hiddenLabelHi = "";

      if (circuitId === "disease_clearance") {
        inputs = {
          labAx: att.labAx,
          labAy: att.labAy,
          expectedRecordType: 2,
          minIssuedAt,
          verifierNonce,
          patientSecretHash: att.patientSecretHash,
          recordType: att.recordType,
          statusValue: att.metricValue,
          secondaryFlag: att.secondaryFlag,
          issuedAt: att.issuedAt,
          salt: att.salt,
          S: att.signature.S,
          R8x: att.signature.R8x,
          R8y: att.signature.R8y,
        };
        claimLabelEn = "Infectious / TB Screening: Negative (Clear)";
        claimLabelHi = "संक्रमण / टीबी जांच: सुरक्षित (नेगेटिव)";
        hiddenLabelEn = "Test date, ABHA ID, blood sugar & all other reports";
        hiddenLabelHi = "जांच की तारीख, आभा आईडी, शुगर और बाकी सभी रिपोर्ट";
      } else if (circuitId === "sugar_range") {
        inputs = {
          labAx: att.labAx,
          labAy: att.labAy,
          expectedRecordType: 1,
          maxThreshold: 65,
          minIssuedAt,
          verifierNonce,
          patientSecretHash: att.patientSecretHash,
          recordType: att.recordType,
          hba1cScaled: att.metricValue,
          secondaryFlag: att.secondaryFlag,
          issuedAt: att.issuedAt,
          salt: att.salt,
          S: att.signature.S,
          R8x: att.signature.R8x,
          R8y: att.signature.R8y,
        };
        claimLabelEn = "Blood Sugar (HbA1c) Controlled (<= 6.5%)";
        claimLabelHi = "ब्लड शुगर नियंत्रण में है (<= 6.5%)";
        hiddenLabelEn = "Exact HbA1c %, TB history, birth date & full file";
        hiddenLabelHi = "सटीक शुगर नंबर, टीबी इतिहास, जन्मतिथि और पूरी फाइल";
      } else {
        const maxBirthYear = new Date().getFullYear() - 18;
        inputs = {
          labAx: att.labAx,
          labAy: att.labAy,
          expectedRecordType: 3,
          maxBirthYear,
          minIssuedAt,
          verifierNonce,
          patientSecretHash: att.patientSecretHash,
          recordType: att.recordType,
          birthYear: att.metricValue,
          immunizedFlag: att.secondaryFlag,
          issuedAt: att.issuedAt,
          salt: att.salt,
          S: att.signature.S,
          R8x: att.signature.R8x,
          R8y: att.signature.R8y,
        };
        claimLabelEn = "Age 18+ & Immunization Verified";
        claimLabelHi = "उम्र 18+ और टीकाकरण प्रमाणित है";
        hiddenLabelEn = "Exact birth date, ABHA number & unrelated lab reports";
        hiddenLabelHi = "सटीक जन्मतिथि, आभा नंबर और अन्य रिपोर्ट";
      }

      const { proof, publicSignals } = await generateProofInWorker(
        circuitId,
        inputs
      );

      const payload: CompactPranaProofPayload = {
        v: 1,
        c: circuitId,
        issuerId: att.issuerId,
        p: proof,
        s: publicSignals,
        ts: Math.floor(Date.now() / 1000),
      };

      const qrString = encodeProofToQrString(payload);
      const proofId = `proof-${circuitId}-${Date.now()}`;

      await db.proofs.put({
        id: proofId,
        recordId: matchingRecord.id,
        circuitId,
        issuerName: att.issuerName,
        issuerNameHi: att.issuerNameHi,
        claimLabelEn,
        claimLabelHi,
        hiddenLabelEn,
        hiddenLabelHi,
        qrString,
        payload,
        createdAt: Date.now(),
      });

      await refreshProofs();
      router.push(`/patient/share/${proofId}`);
    } catch (err) {
      const raw = err instanceof Error ? err.message : "Failed";
      if (raw.includes("Assert Failed")) {
        setError(
          lang === "hi"
            ? `${t.prove.errorPrefix} आपकी रिपोर्ट की संख्या सुरक्षित सीमा से बाहर है, इसलिए यह मुहर नहीं बन सकती।`
            : `${t.prove.errorPrefix} Your lab reading does not satisfy the safe condition (e.g., HbA1c > 6.5% or Positive status).`
        );
      } else {
        setError(`${t.prove.errorPrefix} ${raw}`);
      }
    } finally {
      setBusyCircuit(null);
    }
  };

  const options: Array<{
    id: CircuitId;
    icon: typeof ShieldCheck;
    color: string;
  }> = [
    { id: "disease_clearance", icon: ShieldCheck, color: "bg-[#0D47A1] text-white" },
    { id: "sugar_range", icon: Droplets, color: "bg-[#2196F3] text-white" },
    { id: "eligibility_check", icon: Syringe, color: "bg-[#1565C0] text-white" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/patient/vault"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#90CAF9] bg-white px-4 py-2 text-sm font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.common.back}</span>
        </Link>
      </div>

      {/* Guided 3-Step Visual Stepper */}
      <Stepper
        step={busyCircuit ? 3 : 2}
        theme="light"
        accentColor="#2196F3"
        frame={false}
        showFooter={false}
        disableStepIndicators={true}
      >
        <Step title={lang === "hi" ? "ताला खुला" : "Vault Unlocked"} />
        <Step title={lang === "hi" ? "सबूत चुनें" : "Select Proof"} />
        <Step title={lang === "hi" ? "QR पर्ची" : "Share QR Pass"} />
      </Stepper>

      <section className="grid grid-cols-1 gap-4 rounded-3xl border-2 border-[#90CAF9] bg-white p-6 shadow-xs lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-8">
          <h1 className="text-2xl font-extrabold text-[#0D47A1] sm:text-3xl">
            {t.prove.title}
          </h1>
          <p className="mt-1 text-base font-medium text-[#475569]">
            {t.prove.subtitle}
          </p>
        </div>
        <div className="lg:col-span-4">
          <VoiceSpeakerButton text={t.prove.voiceSummary} />
        </div>
      </section>

      {busyCircuit && (
        <div className="flex items-center justify-center gap-3 rounded-3xl border-2 border-[#2196F3] bg-[#E3F2FD] p-5 text-lg font-extrabold text-[#0D47A1]">
          <Loader2 className="h-6 w-6 animate-spin text-[#2196F3]" />
          <DecryptedText
            text={t.prove.generating}
            animateOn="view"
            sequential={true}
            speed={40}
            scrambleColor="#2196F3"
          />
        </div>
      )}

      {error && (
        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-bold text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {options.map((opt) => {
          const Icon = opt.icon;
          const copy = t.prove.options[opt.id];
          const hasRecord = records.some((r) => r.claimSchema === opt.id);

          return (
            <button
              key={opt.id}
              type="button"
              disabled={busyCircuit !== null || !hasRecord}
              onClick={() => generateProofFor(opt.id)}
              className="block h-full text-left disabled:opacity-50"
            >
              <SpotlightCard
                theme="light"
                spotlightColor="#2196F3"
                intensity={0.2}
                className="flex h-full flex-col justify-between border-2 border-[#90CAF9] !p-6 transition hover:border-[#0D47A1]"
              >
                <div>
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl ${opt.color}`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <div className="mt-4 text-xl font-extrabold text-[#0F172A]">
                    {copy.title}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#0D47A1]">
                    {copy.desc}
                  </div>
                </div>

                <div className="mt-4 inline-flex items-start gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-[#B91C1C]">
                  <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{copy.hidden}</span>
                </div>
              </SpotlightCard>
            </button>
          );
        })}
      </div>
    </div>
  );
}
