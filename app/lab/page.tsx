"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, FileJson, FlaskConical, Send } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { derivePatientSecretHash } from "@/lib/zk/eddsaClaim";
import type { CircuitId } from "@/lib/zk/types";
import type { IssuedInboxItem } from "@/lib/abdm/inboxStore";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

export default function LabSimulatorPage() {
  const { t, lang } = useTranslation();

  const [abhaAddress, setAbhaAddress] = useState("ramesh.rampur@abdm");
  const [patientName, setPatientName] = useState("Ramesh Kumar");
  const [issuerId, setIssuerId] = useState("hip-rampur-phc-01");
  const [claimSchema, setClaimSchema] = useState<CircuitId>("sugar_range");
  const [hba1cPct, setHba1cPct] = useState("5.9");
  const [tbNegative, setTbNegative] = useState(true);
  const [birthYear, setBirthYear] = useState("1992");
  const [immunized, setImmunized] = useState(true);

  const [busy, setBusy] = useState(false);
  const [issuedItem, setIssuedItem] = useState<IssuedInboxItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedAbha = localStorage.getItem("prana_active_abha");
    const savedName = localStorage.getItem("prana_active_name");
    if (savedAbha) setAbhaAddress(savedAbha);
    if (savedName) setPatientName(savedName);
  }, []);

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setIssuedItem(null);

    try {
      let secretHash = localStorage.getItem("prana_active_secret_hash");
      if (!secretHash || abhaAddress !== localStorage.getItem("prana_active_abha")) {
        secretHash = await derivePatientSecretHash(
          abhaAddress,
          "a1b2c3d4e5f60718293a4b5c6d7e8f90"
        );
      }

      let metricValue = 0;
      let secondaryFlag = 0;

      if (claimSchema === "sugar_range") {
        metricValue = Math.round(parseFloat(hba1cPct || "5.9") * 10);
      } else if (claimSchema === "disease_clearance") {
        metricValue = tbNegative ? 0 : 1;
      } else {
        metricValue = parseInt(birthYear || "1992", 10);
        secondaryFlag = immunized ? 1 : 0;
      }

      const res = await fetch("/api/lab/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issuerId,
          abhaAddress,
          patientName,
          patientSecretHash: secretHash,
          claimSchema,
          metricValue,
          secondaryFlag,
          birthYear: parseInt(birthYear || "1992", 10),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to issue report");
      }
      setIssuedItem(data.item);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Issue failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border-2 border-[#90CAF9] bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2196F3] text-white">
            <FlaskConical className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0D47A1]">{t.lab.title}</h1>
            <p className="mt-1 text-sm font-medium text-[#475569]">
              {t.lab.subtitle}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: FHIR DiagnosticReport Form */}
        <form
          onSubmit={handleIssue}
          className="space-y-4 rounded-3xl border border-[#90CAF9] bg-white p-6 shadow-xs lg:col-span-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-extrabold uppercase text-[#475569]">
                Patient ABHA Address
              </label>
              <input
                type="text"
                value={abhaAddress}
                onChange={(e) => setAbhaAddress(e.target.value)}
                className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase text-[#475569]">
                Patient Name
              </label>
              <input
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-extrabold uppercase text-[#475569]">
                ABDM Lab (HIP)
              </label>
              <select
                value={issuerId}
                onChange={(e) => setIssuerId(e.target.value)}
                className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
              >
                <option value="hip-rampur-phc-01">Rampur District Hospital Lab</option>
                <option value="hip-city-path-02">Jan Aushadhi Diagnostics</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase text-[#475569]">
                Diagnostic Report Type
              </label>
              <select
                value={claimSchema}
                onChange={(e) => setClaimSchema(e.target.value as CircuitId)}
                className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
              >
                <option value="sugar_range">HbA1c Blood Sugar Panel</option>
                <option value="disease_clearance">TB / Infectious Disease Screening</option>
                <option value="eligibility_check">Age & Immunization Record</option>
              </select>
            </div>
          </div>

          {claimSchema === "sugar_range" && (
            <div>
              <label className="block text-xs font-extrabold uppercase text-[#475569]">
                HbA1c % (Try 5.9% for pass, or 8.4% to test ZK rejection)
              </label>
              <input
                type="number"
                step="0.1"
                min="3.0"
                max="16.0"
                value={hba1cPct}
                onChange={(e) => setHba1cPct(e.target.value)}
                className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-3.5 py-2.5 text-base font-bold text-[#0F172A]"
              />
            </div>
          )}

          {claimSchema === "disease_clearance" && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setTbNegative(true)}
                className={`flex-1 rounded-2xl border-2 py-3 text-sm font-bold ${
                  tbNegative
                    ? "border-[#0D47A1] bg-[#E3F2FD] text-[#0D47A1]"
                    : "border-slate-200 bg-white text-[#475569]"
                }`}
              >
                Negative (Clear)
              </button>
              <button
                type="button"
                onClick={() => setTbNegative(false)}
                className={`flex-1 rounded-2xl border-2 py-3 text-sm font-bold ${
                  !tbNegative
                    ? "border-[#B91C1C] bg-red-50 text-[#B91C1C]"
                    : "border-slate-200 bg-white text-[#475569]"
                }`}
              >
                Positive
              </button>
            </div>
          )}

          {claimSchema === "eligibility_check" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase text-[#475569]">
                  Birth Year
                </label>
                <input
                  type="number"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="mt-1 w-full rounded-2xl border-2 border-[#90CAF9]/70 bg-[#F2F8FE] px-3.5 py-2.5 text-sm font-bold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase text-[#475569]">
                  Immunization
                </label>
                <button
                  type="button"
                  onClick={() => setImmunized(!immunized)}
                  className={`mt-1 w-full rounded-2xl border-2 py-2.5 text-sm font-bold ${
                    immunized
                      ? "border-[#0D47A1] bg-[#E3F2FD] text-[#0D47A1]"
                      : "border-slate-200 bg-slate-50 text-[#475569]"
                  }`}
                >
                  {immunized ? "Complete" : "Pending"}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-red-50 p-3 text-sm font-bold text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0D47A1] px-5 py-3 text-base font-extrabold text-white shadow-xs hover:bg-[#1565C0] disabled:opacity-60"
          >
            <Send className="h-5 w-5" />
            <span>{busy ? t.common.loading : t.lab.issueBtn}</span>
          </button>
        </form>

        {/* Right: Live Signed FHIR Bundle & EdDSA Signature */}
        <SpotlightCard
          theme="light"
          spotlightColor="#2196F3"
          intensity={0.14}
          className="border border-[#90CAF9] !p-6 lg:col-span-6"
        >
          {issuedItem ? (
            <div>
              <div className="flex items-center gap-2 text-base font-extrabold text-[#0D47A1]">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                <span>{t.lab.issuedSuccess}</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#475569]">
                {lang === "hi"
                  ? "मरीज़ लॉकर में जाकर 'नई रिपोर्ट लाएँ' दबाएँ।"
                  : 'Open Patient Locker and click "Fetch Lab Reports" to pull this encrypted record.'}
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs font-extrabold uppercase text-[#0D47A1]">
                <FileJson className="h-4 w-4 text-[#2196F3]" />
                <span>NRCeS FHIR R4 DiagnosticReportLab + BabyJubJub Signature</span>
              </div>
              <pre className="mt-2 max-h-[420px] overflow-auto rounded-2xl bg-slate-900 p-4 text-[11px] text-sky-300">
                {JSON.stringify(
                  {
                    fhirBundle: issuedItem.fhirBundle,
                    attestation: issuedItem.attestation,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          ) : (
            <div className="py-12 text-center">
              <FileJson className="mx-auto h-10 w-10 text-[#90CAF9]" />
              <p className="mt-3 text-sm font-bold text-[#475569]">
                {lang === "hi"
                  ? "रिपोर्ट भेजने पर यहाँ हस्ताक्षरित FHIR R4 बंडल दिखेगा।"
                  : "Issue a report on the left to inspect the signed NRCeS FHIR R4 bundle and Poseidon EdDSA signature here."}
              </p>
            </div>
          )}
        </SpotlightCard>
      </div>
    </div>
  );
}
