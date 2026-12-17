"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { db, type StoredProofRow } from "@/lib/vault/db";
import { ProofQRCard } from "@/components/ProofQRCard";
import { useTranslation } from "@/lib/i18n/useTranslation";
import TiltedCard from "@/components/reactbits/TiltedCard";
import Stepper, { Step } from "@/components/reactbits/Stepper";

export default function ShareProofPage() {
  const params = useParams<{ id: string }>();
  const { t, lang } = useTranslation();
  const [proofRow, setProofRow] = useState<StoredProofRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const row = await db.proofs.get(params.id);
      setProofRow(row ?? null);
      setLoading(false);
    })();
  }, [params.id]);

  return (
    <div className="space-y-5">
      <Link
        href="/patient/vault"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#90CAF9] bg-white px-4 py-2 text-sm font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.back}</span>
      </Link>

      <Stepper
        step={3}
        theme="light"
        accentColor="#2196F3"
        frame={false}
        showFooter={false}
        disableStepIndicators={true}
      >
        <Step title={lang === "hi" ? "ताला खुला" : "Vault Unlocked"} />
        <Step title={lang === "hi" ? "सबूत चुना" : "Proof Created"} />
        <Step title={lang === "hi" ? "QR पर्ची तैयार" : "Safe QR Ready"} />
      </Stepper>

      {loading ? (
        <div className="rounded-3xl bg-white p-8 text-center font-bold text-[#475569]">
          {t.common.loading}
        </div>
      ) : proofRow ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <TiltedCard
              rotateAmplitude={6}
              scaleOnHover={1.015}
              glare={0.2}
              glareColor="#90CAF9"
              shadow={0.35}
              radius={24}
              containerHeight="auto"
              containerWidth="100%"
            >
              <ProofQRCard proofRow={proofRow} />
            </TiltedCard>
          </div>

          <aside className="space-y-4 lg:col-span-6">
            <section className="rounded-3xl border border-[#90CAF9] bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2 text-lg font-extrabold text-[#0D47A1]">
                <ShieldCheck className="h-6 w-6 text-[#2196F3]" />
                <span>
                  {lang === "hi"
                    ? "ज़िरो-नॉलेज सुरक्षा विवरण"
                    : "Zero-Knowledge Privacy Breakdown"}
                </span>
              </div>
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-[#90CAF9] bg-[#E3F2FD] p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#0D47A1]">
                    <CheckCircle2 className="h-4 w-4 text-[#2196F3]" />
                    <span>{t.share.shownLabel}</span>
                  </div>
                  <p className="mt-1 text-base font-extrabold text-[#0F172A]">
                    {lang === "hi" ? proofRow.claimLabelHi : proofRow.claimLabelEn}
                  </p>
                </div>

                <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#B91C1C]">
                    <EyeOff className="h-4 w-4" />
                    <span>{t.share.hiddenLabel}</span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-red-900">
                    {lang === "hi" ? proofRow.hiddenLabelHi : proofRow.hiddenLabelEn}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  href="/clinic"
                  className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0D47A1] px-5 py-3 text-base font-extrabold text-white transition hover:bg-[#1565C0]"
                >
                  <Stethoscope className="h-5 w-5" />
                  <span>
                    {lang === "hi"
                      ? "क्लिनिक पोर्टल में अभी जाँचें"
                      : "Verify This Pass in Clinic Portal"}
                  </span>
                </Link>
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center font-bold text-[#B91C1C]">
          Proof pass not found on this device.
        </div>
      )}
    </div>
  );
}
