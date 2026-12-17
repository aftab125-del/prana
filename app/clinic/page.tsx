"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardPaste,
  EyeOff,
  FileCode2,
  History,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { QrScanner } from "@/components/QrScanner";
import { decodeProofFromQrString } from "@/lib/zk/qrCodec";
import { verifyPranaProof } from "@/lib/zk/verifyProof";
import type {
  CompactPranaProofPayload,
  TrustedLabEntry,
  VerificationResult,
} from "@/lib/zk/types";
import { db, type ClinicAuditRow } from "@/lib/vault/db";
import DecryptedText from "@/components/reactbits/DecryptedText";
import CountUp from "@/components/reactbits/CountUp";
import AnimatedList, { type AnimatedListItem } from "@/components/reactbits/AnimatedList";

export default function ClinicVerifierPage() {
  const { t, lang } = useTranslation();
  const [mode, setMode] = useState<"scan" | "paste">("paste");
  const [rawInput, setRawInput] = useState("");
  const [trustedLabs, setTrustedLabs] = useState<TrustedLabEntry[]>([]);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [decodedPayload, setDecodedPayload] =
    useState<CompactPranaProofPayload | null>(null);
  const [auditLogs, setAuditLogs] = useState<ClinicAuditRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAudits = async () => {
    const rows = await db.clinicAudits.orderBy("verifiedAt").reverse().limit(8).toArray();
    setAuditLogs(rows);
  };

  useEffect(() => {
    loadAudits();
    (async () => {
      try {
        const res = await fetch("/api/lab/registry");
        if (res.ok) {
          const data = (await res.json()) as { labs: TrustedLabEntry[] };
          setTrustedLabs(data.labs);
          localStorage.setItem("prana_trusted_labs", JSON.stringify(data.labs));
          return;
        }
      } catch {
        // Offline fallback
      }
      const cached = localStorage.getItem("prana_trusted_labs");
      if (cached) {
        setTrustedLabs(JSON.parse(cached) as TrustedLabEntry[]);
      }
    })();
  }, []);

  const runVerification = async (inputString: string) => {
    setBusy(true);
    setParseError(null);
    setResult(null);
    setDecodedPayload(null);

    try {
      const payload = decodeProofFromQrString(inputString);
      setDecodedPayload(payload);
      const labsToCheck =
        trustedLabs.length > 0
          ? trustedLabs
          : JSON.parse(localStorage.getItem("prana_trusted_labs") || "[]");
      const verification = await verifyPranaProof(payload, labsToCheck);
      setResult(verification);

      await db.clinicAudits.put({
        id: `audit-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        verifiedAt: Date.now(),
        valid: verification.valid,
        circuitId: verification.circuitId,
        labName: verification.trustedLab?.name ?? "Untrusted / Unknown Lab",
        labNameHi: verification.trustedLab?.nameHi ?? "अज्ञात लैब",
        claimSummaryEn: verification.claimSummaryEn,
        claimSummaryHi: verification.claimSummaryHi,
        verifierNonce: verification.verifierNonce,
      });
      await loadAudits();
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Invalid QR or proof code");
    } finally {
      setBusy(false);
    }
  };

  const handleLoadLatestProof = async () => {
    const latest = await db.proofs.orderBy("createdAt").reverse().first();
    if (!latest) {
      setParseError(
        lang === "hi"
          ? "पहले मरीज़ लॉकर से एक सुरक्षित पर्ची बनाएँ।"
          : "Create a proof in the Patient Locker first, then load it here."
      );
      return;
    }
    setMode("paste");
    setRawInput(latest.qrString);
    await runVerification(latest.qrString);
  };

  const handleTamperTest = async () => {
    const latest = await db.proofs.orderBy("createdAt").reverse().first();
    if (!latest) {
      setParseError("Create a valid proof first to run a tamper simulation.");
      return;
    }
    const tampered = structuredClone(latest.payload);
    tampered.s[0] =
      tampered.s[0].slice(0, -1) + (tampered.s[0].endsWith("1") ? "2" : "1");
    const jsonStr = JSON.stringify(tampered);
    setMode("paste");
    setRawInput(jsonStr);
    await runVerification(jsonStr);
  };

  const auditListItems: AnimatedListItem[] = auditLogs.map((log) => ({
    id: log.id,
    icon: log.valid ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
    ) : (
      <XCircle className="h-4 w-4 text-[#B91C1C]" />
    ),
    title: lang === "hi" ? log.claimSummaryHi : log.claimSummaryEn,
    description: lang === "hi" ? log.labNameHi : log.labName,
    meta: log.valid ? "VERIFIED" : "REJECTED",
  }));

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#90CAF9] bg-white p-6 shadow-xs lg:flex-row lg:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E3F2FD] text-[#0D47A1]">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#0D47A1]">
              {t.clinic.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-[#475569]">
              {t.clinic.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleLoadLatestProof}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#0D47A1] px-4 py-2 text-sm font-bold text-white hover:bg-[#1565C0]"
          >
            <Sparkles className="h-4 w-4 text-[#90CAF9]" />
            <span>{t.clinic.loadLatest}</span>
          </button>
          <button
            type="button"
            onClick={handleTamperTest}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-2 text-sm font-bold text-[#B91C1C] hover:bg-red-100"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>{t.clinic.tamperTest}</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: QR Scanner & Input */}
        <section className="space-y-4 rounded-3xl border border-[#90CAF9] bg-white p-5 shadow-xs lg:col-span-6">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("scan")}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl text-sm font-bold transition ${
                mode === "scan"
                  ? "bg-[#0D47A1] text-white"
                  : "bg-[#E3F2FD]/70 text-[#0D47A1]"
              }`}
            >
              <Camera className="h-4 w-4" />
              <span>{t.clinic.scanTab}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("paste")}
              className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl text-sm font-bold transition ${
                mode === "paste"
                  ? "bg-[#0D47A1] text-white"
                  : "bg-[#E3F2FD]/70 text-[#0D47A1]"
              }`}
            >
              <ClipboardPaste className="h-4 w-4" />
              <span>{t.clinic.pasteTab}</span>
            </button>
          </div>

          {mode === "scan" ? (
            <QrScanner
              onScanSuccess={(decoded) => {
                setRawInput(decoded);
                runVerification(decoded);
              }}
            />
          ) : (
            <div className="space-y-3">
              <textarea
                rows={5}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder={t.clinic.pastePlaceholder}
                className="w-full rounded-2xl border-2 border-[#90CAF9]/80 bg-[#F2F8FE] p-3 font-mono text-xs text-[#0F172A] focus:border-[#0D47A1] focus:outline-none"
              />
              <button
                type="button"
                disabled={busy || !rawInput.trim()}
                onClick={() => runVerification(rawInput)}
                className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#2196F3] px-5 py-3 text-base font-extrabold text-white hover:bg-[#1976D2] disabled:opacity-50"
              >
                {busy ? t.common.loading : t.clinic.verifyBtn}
              </button>
            </div>
          )}

          {parseError && (
            <div className="flex items-center gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-bold text-[#B91C1C]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}

          {/* Trusted Lab Registry */}
          <div className="rounded-2xl border border-[#90CAF9]/70 bg-[#E3F2FD]/50 p-4">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-[#0D47A1]">
              <Building2 className="h-4 w-4 text-[#2196F3]" />
              <span>
                {lang === "hi"
                  ? "विश्वसनीय ABDM लैब रजिस्ट्री"
                  : "Cached Trusted ABDM Lab Registry"}
              </span>
            </div>
            <div className="mt-2 space-y-1.5">
              {trustedLabs.map((lab) => (
                <div
                  key={lab.issuerId}
                  className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs"
                >
                  <span className="font-bold text-[#0F172A]">
                    {lang === "hi" ? lab.nameHi : lab.name}
                  </span>
                  <span className="font-mono text-[11px] text-[#0D47A1]">
                    Ax:{lab.ax.slice(0, 8)}...
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Verification Result & Clinic Audit History */}
        <div className="space-y-5 lg:col-span-6">
          {result ? (
            <section
              className={`rounded-3xl border-2 p-6 shadow-md ${
                result.valid
                  ? "border-emerald-700 bg-emerald-50"
                  : "border-[#B91C1C] bg-red-50"
              }`}
            >
              <div className="flex items-center gap-3">
                {result.valid ? (
                  <CheckCircle2 className="h-9 w-9 shrink-0 text-emerald-700" />
                ) : (
                  <XCircle className="h-9 w-9 shrink-0 text-[#B91C1C]" />
                )}
                <div>
                  <h2
                    className={`text-xl font-extrabold ${
                      result.valid ? "text-emerald-900" : "text-[#B91C1C]"
                    }`}
                  >
                    <DecryptedText
                      text={result.valid ? t.clinic.verifiedTitle : t.clinic.rejectedTitle}
                      animateOn="view"
                      sequential={true}
                      speed={35}
                      scrambleColor={result.valid ? "#047857" : "#B91C1C"}
                    />
                  </h2>
                  {result.trustedLab && (
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {lang === "hi" ? result.trustedLab.nameHi : result.trustedLab.name}
                    </p>
                  )}
                </div>
              </div>

              {result.valid ? (
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl bg-white p-4">
                    <div className="text-xs font-extrabold uppercase text-emerald-800">
                      {t.share.shownLabel}
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-[#0F172A]">
                      {lang === "hi" ? result.claimSummaryHi : result.claimSummaryEn}
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-white/85 p-3 text-xs font-semibold text-[#475569]">
                    <div className="flex items-start gap-2">
                      <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                      <span>
                        {lang === "hi" ? result.hiddenSummaryHi : result.hiddenSummaryEn}
                      </span>
                    </div>
                    <div className="shrink-0 rounded-xl bg-[#E3F2FD] px-2.5 py-1 font-extrabold text-[#0D47A1]">
                      <CountUp to={0} suffix=" B" trigger="load" />{" "}
                      {lang === "hi" ? "लीक" : "leaked"}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm font-bold text-[#B91C1C]">
                  {result.errorReason}
                </p>
              )}

              {decodedPayload && (
                <details className="mt-4 rounded-2xl border border-[#90CAF9] bg-white p-4">
                  <summary className="flex cursor-pointer items-center gap-2 text-sm font-extrabold text-[#0D47A1]">
                    <FileCode2 className="h-4 w-4 text-[#2196F3]" />
                    <span>{t.clinic.receivedTitle}</span>
                  </summary>
                  <p className="mt-2 text-xs text-[#475569]">
                    {t.clinic.receivedSubtitle}
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-bold">
                    <div className="rounded-xl bg-[#E3F2FD]/60 p-2 text-[#0D47A1]">
                      Groth16: {result.mathValid ? "PASS" : "FAIL"}
                    </div>
                    <div className="rounded-xl bg-[#E3F2FD]/60 p-2 text-[#0D47A1]">
                      Lab Key: {result.trustedLab ? "TRUSTED" : "UNKNOWN"}
                    </div>
                    <div className="rounded-xl bg-[#E3F2FD]/60 p-2 text-[#0D47A1]">
                      Policy: {result.policyValid ? "PASS" : "FAIL"}
                    </div>
                  </div>
                  <pre className="mt-3 max-h-48 overflow-auto rounded-xl bg-slate-900 p-3 text-[11px] text-sky-300">
                    {JSON.stringify(
                      {
                        circuit: decodedPayload.c,
                        publicSignals: decodedPayload.s,
                        proof: decodedPayload.p,
                      },
                      null,
                      2
                    )}
                  </pre>
                </details>
              )}
            </section>
          ) : (
            <section className="rounded-3xl border-2 border-dashed border-[#90CAF9] bg-white p-8 text-center">
              <Stethoscope className="mx-auto h-10 w-10 text-[#90CAF9]" />
              <p className="mt-2 text-sm font-bold text-[#475569]">
                {lang === "hi"
                  ? "सत्यापन परिणाम यहाँ दिखेगा।"
                  : "Scan or paste a Prana QR pass to see the cryptographic verification stamp here."}
              </p>
            </section>
          )}

          {/* Zero-Leakage Clinic Audit Log (React Bits AnimatedList) */}
          <section className="rounded-3xl border border-[#90CAF9]/70 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#0D47A1]">
                <History className="h-4 w-4 text-[#2196F3]" />
                <span>
                  {lang === "hi"
                    ? "हाल की जांच लॉग (बिना मरीज़ नाम के)"
                    : "Recent Clinic Audit Log (Zero Patient Identity)"}
                </span>
              </div>
              <span className="rounded-full bg-[#E3F2FD] px-2.5 py-0.5 text-xs font-extrabold text-[#0D47A1]">
                <CountUp to={auditLogs.length} duration={0.5} trigger="load" />
              </span>
            </div>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-[#475569]">
                {lang === "hi" ? "अभी कोई जांच दर्ज नहीं है।" : "No scans verified yet."}
              </p>
            ) : (
              <AnimatedList
                items={auditListItems}
                theme="light"
                accentColor="#2196F3"
                frame={false}
                showGradients={false}
                maxHeight={260}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
