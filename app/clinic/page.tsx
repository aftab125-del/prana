"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardPaste,
  EyeOff,
  FileCode2,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  XCircle,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { QrScanner } from "@/components/QrScanner";
import { decodeProofFromQrString } from "@/lib/zk/qrCodec";
import { verifyPranaProof } from "@/lib/zk/verifyProof";
import type { CompactPranaProofPayload, TrustedLabEntry, VerificationResult } from "@/lib/zk/types";
import { db } from "@/lib/vault/db";

export default function ClinicVerifierPage() {
  const { t, lang } = useTranslation();
  const [mode, setMode] = useState<"scan" | "paste">("paste");
  const [rawInput, setRawInput] = useState("");
  const [trustedLabs, setTrustedLabs] = useState<TrustedLabEntry[]>([]);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [decodedPayload, setDecodedPayload] = useState<CompactPranaProofPayload | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Load & cache trusted ABDM lab registry in localStorage for offline clinic verification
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
    // Flip last digit of publicSignal[0]
    tampered.s[0] = tampered.s[0].slice(0, -1) + (tampered.s[0].endsWith("1") ? "2" : "1");
    const jsonStr = JSON.stringify(tampered);
    setMode("paste");
    setRawInput(jsonStr);
    await runVerification(jsonStr);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="rounded-3xl border-2 border-[#312E81]/20 bg-white p-6 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-[#312E81]">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#312E81]">
              {t.clinic.title}
            </h1>
            <p className="mt-1 text-sm font-medium text-[#64748B]">
              {t.clinic.subtitle}
            </p>
          </div>
        </div>

        {/* Quick Demo Shortcuts */}
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleLoadLatestProof}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#14532D] px-4 py-2 text-sm font-bold text-white hover:bg-[#166534]"
          >
            <Sparkles className="h-4 w-4" />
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

      {/* Scanner / Paste Tabs */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setMode("scan")}
            className={`flex min-h-[46px] items-center justify-center gap-2 rounded-2xl text-sm font-bold transition ${
              mode === "scan"
                ? "bg-[#312E81] text-white"
                : "bg-slate-100 text-[#1E293B]"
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
                ? "bg-[#312E81] text-white"
                : "bg-slate-100 text-[#1E293B]"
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
              rows={4}
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder={t.clinic.pastePlaceholder}
              className="w-full rounded-2xl border-2 border-slate-200 bg-[#FAF8F5] p-3 font-mono text-xs text-[#1E293B] focus:border-[#312E81] focus:outline-none"
            />
            <button
              type="button"
              disabled={busy || !rawInput.trim()}
              onClick={() => runVerification(rawInput)}
              className="flex min-h-[52px] w-full items-center justify-center rounded-2xl bg-[#312E81] px-5 py-3 text-base font-extrabold text-white hover:bg-indigo-950 disabled:opacity-50"
            >
              {busy ? t.common.loading : t.clinic.verifyBtn}
            </button>
          </div>
        )}
      </section>

      {parseError && (
        <div className="flex items-center gap-3 rounded-2xl border-2 border-red-200 bg-red-50 p-4 text-sm font-bold text-[#B91C1C]">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Verification Stamp */}
      {result && (
        <section
          className={`rounded-3xl border-2 p-6 shadow-md ${
            result.valid
              ? "border-[#14532D] bg-[#ECFDF5]"
              : "border-[#B91C1C] bg-red-50"
          }`}
        >
          <div className="flex items-center gap-3">
            {result.valid ? (
              <CheckCircle2 className="h-9 w-9 shrink-0 text-[#14532D]" />
            ) : (
              <XCircle className="h-9 w-9 shrink-0 text-[#B91C1C]" />
            )}
            <div>
              <h2
                className={`text-xl font-extrabold ${
                  result.valid ? "text-[#14532D]" : "text-[#B91C1C]"
                }`}
              >
                {result.valid ? t.clinic.verifiedTitle : t.clinic.rejectedTitle}
              </h2>
              {result.trustedLab && (
                <p className="text-sm font-semibold text-[#1E293B]">
                  {lang === "hi" ? result.trustedLab.nameHi : result.trustedLab.name}
                </p>
              )}
            </div>
          </div>

          {result.valid ? (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl bg-white p-4">
                <div className="text-xs font-extrabold uppercase text-[#14532D]">
                  {t.share.shownLabel}
                </div>
                <div className="mt-1 text-lg font-extrabold text-[#1E293B]">
                  {lang === "hi" ? result.claimSummaryHi : result.claimSummaryEn}
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-2xl bg-white/75 p-3 text-xs font-semibold text-[#64748B]">
                <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" />
                <span>
                  {lang === "hi" ? result.hiddenSummaryHi : result.hiddenSummaryEn}
                </span>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm font-bold text-[#B91C1C]">
              {result.errorReason}
            </p>
          )}

          {/* Judge Transparency Drawer */}
          {decodedPayload && (
            <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <summary className="flex cursor-pointer items-center gap-2 text-sm font-extrabold text-[#312E81]">
                <FileCode2 className="h-4 w-4" />
                <span>{t.clinic.receivedTitle}</span>
              </summary>
              <p className="mt-2 text-xs text-[#64748B]">
                {t.clinic.receivedSubtitle}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-bold">
                <div className="rounded-xl bg-slate-50 p-2">
                  Groth16: {result.mathValid ? "PASS" : "FAIL"}
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  Lab Key: {result.trustedLab ? "TRUSTED" : "UNKNOWN"}
                </div>
                <div className="rounded-xl bg-slate-50 p-2">
                  Policy: {result.policyValid ? "PASS" : "FAIL"}
                </div>
              </div>
              <pre className="mt-3 max-h-48 overflow-auto rounded-xl bg-slate-900 p-3 text-[11px] text-emerald-300">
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
      )}
    </div>
  );
}
