"use client";

import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Check, Copy, Download, EyeOff, ShieldCheck, WifiOff } from "lucide-react";
import type { StoredProofRow } from "@/lib/vault/db";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { VoiceSpeakerButton } from "./VoiceSpeakerButton";

export function ProofQRCard({ proofRow }: { proofRow: StoredProofRow }) {
  const { lang, t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const claimText = lang === "hi" ? proofRow.claimLabelHi : proofRow.claimLabelEn;
  const hiddenText = lang === "hi" ? proofRow.hiddenLabelHi : proofRow.hiddenLabelEn;
  const issuerText = lang === "hi" ? proofRow.issuerNameHi : proofRow.issuerName;

  const speechText =
    lang === "hi"
      ? `प्राण सुरक्षित पर्ची। क्लिनिक को यह दिखेगा: ${claimText}। यह पूरी तरह गुप्त रहेगा: ${hiddenText}।`
      : `Prana Safe Pass. Shown to clinic: ${claimText}. Hidden and protected: ${hiddenText}.`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(proofRow.qrString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPng = () => {
    const canvas = qrContainerRef.current?.querySelector("canvas");
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `prana-pass-${proofRow.circuitId}.png`;
    a.click();
  };

  return (
    <div className="overflow-hidden rounded-3xl border-2 border-[#0D47A1] bg-white shadow-md">
      {/* Header */}
      <div className="bg-[#0D47A1] px-5 py-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#90CAF9]" />
            <span className="text-lg font-extrabold">{t.share.title}</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <WifiOff className="h-3.5 w-3.5" />
            {t.common.offlineReady}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#E3F2FD]">
          {t.share.issuedBy}: {issuerText}
        </p>
      </div>

      {/* Shown Claim Banner */}
      <div className="border-b border-[#90CAF9] bg-[#E3F2FD] px-5 py-4">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#0D47A1]">
          {t.share.shownLabel}
        </div>
        <div className="mt-1 text-xl font-extrabold text-[#0D47A1]">{claimText}</div>
      </div>

      {/* QR Code */}
      <div className="flex flex-col items-center px-5 py-6">
        <div
          ref={qrContainerRef}
          className="rounded-2xl border-2 border-[#90CAF9] bg-white p-3 shadow-xs"
        >
          <QRCodeCanvas
            value={proofRow.qrString}
            size={240}
            level="M"
            includeMargin={false}
          />
        </div>
        <p className="mt-3 text-center text-sm font-medium text-[#475569]">
          {t.share.offlineNote}
        </p>
      </div>

      {/* Hidden & Protected Strip */}
      <div className="border-t border-red-200 bg-red-50 px-5 py-4">
        <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#B91C1C]">
          <EyeOff className="h-4 w-4" />
          <span>{t.share.hiddenLabel}</span>
        </div>
        <p className="mt-1 text-sm font-bold text-red-900">{hiddenText}</p>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3 border-t border-[#90CAF9]/50 bg-[#F2F8FE] p-4">
        <VoiceSpeakerButton text={speechText} label={t.share.readAloud} />
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#90CAF9] bg-white px-3 py-2 text-sm font-bold text-[#0D47A1] hover:bg-[#E3F2FD]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? t.share.copied : t.share.copyCode}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPng}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-2 border-[#0D47A1] bg-[#0D47A1] px-3 py-2 text-sm font-bold text-white hover:bg-[#1565C0]"
          >
            <Download className="h-4 w-4" />
            <span>{t.share.saveCard}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
