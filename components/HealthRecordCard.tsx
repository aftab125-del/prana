"use client";

import { Droplets, Lock, ShieldCheck, Syringe } from "lucide-react";
import type { DecryptedHealthRecord } from "@/lib/vault/db";
import { useTranslation } from "@/lib/i18n/useTranslation";

export function HealthRecordCard({ record }: { record: DecryptedHealthRecord }) {
  const { lang, t } = useTranslation();

  let title = "";
  let valueLabel = "";
  let isPositiveAlert = false;
  let Icon = ShieldCheck;
  let accentBg = "bg-[#E3F2FD]/60 border-[#90CAF9]";
  let iconWrap = "bg-[#0D47A1] text-white";

  if (record.claimSchema === "sugar_range") {
    Icon = Droplets;
    title = t.vault.sugarTitle;
    const pct = (record.attestation.metricValue / 10).toFixed(1);
    const controlled = record.attestation.metricValue <= 65;
    isPositiveAlert = !controlled;
    valueLabel =
      lang === "hi"
        ? `HbA1c: ${pct}% (${controlled ? "नियंत्रित" : "अधिक"})`
        : `HbA1c: ${pct}% (${controlled ? "Controlled" : "High"})`;
    if (!controlled) {
      accentBg = "bg-amber-50 border-amber-300";
      iconWrap = "bg-amber-600 text-white";
    }
  } else if (record.claimSchema === "disease_clearance") {
    Icon = ShieldCheck;
    title = t.vault.tbTitle;
    const clear = record.attestation.metricValue === 0;
    isPositiveAlert = !clear;
    valueLabel =
      lang === "hi"
        ? clear
          ? "परिणाम: नेगेटिव (सुरक्षित)"
          : "परिणाम: पॉजिटिव (डॉक्टर से मिलें)"
        : clear
          ? "Result: Negative (Clear)"
          : "Result: Positive (Follow-up)";
    if (!clear) {
      accentBg = "bg-red-50 border-red-200";
      iconWrap = "bg-[#B91C1C] text-white";
    }
  } else {
    Icon = Syringe;
    title = t.vault.eligTitle;
    const immunized = record.attestation.secondaryFlag === 1;
    valueLabel =
      lang === "hi"
        ? `जन्म वर्ष: ${record.attestation.metricValue} | टीका: ${immunized ? "पूर्ण" : "बाकी"}`
        : `Birth Year: ${record.attestation.metricValue} | Vaccine: ${immunized ? "Complete" : "Pending"}`;
    iconWrap = "bg-[#2196F3] text-white";
  }

  const dateText = new Date(record.issuedAt * 1000).toLocaleDateString(
    lang === "hi" ? "hi-IN" : "en-IN",
    { day: "numeric", month: "short", year: "numeric" }
  );

  return (
    <div className={`rounded-3xl border-2 p-4 shadow-xs ${accentBg}`}>
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconWrap}`}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-extrabold text-[#0F172A]">{title}</h3>
          <p className="mt-0.5 text-sm font-medium text-[#475569]">
            {lang === "hi" ? record.issuerNameHi : record.issuerName} • {dateText}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-xl px-3 py-1 text-sm font-bold ${
                isPositiveAlert
                  ? "border border-red-200 bg-white text-[#B91C1C]"
                  : "border border-[#90CAF9] bg-white text-[#0D47A1]"
              }`}
            >
              {valueLabel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-white/90 px-2.5 py-1 text-xs font-semibold text-[#475569]">
              <Lock className="h-3.5 w-3.5 text-[#2196F3]" />
              {t.vault.privateBadge}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
