"use client";

import { Square, Volume2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";

interface VoiceSpeakerButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
}

export function VoiceSpeakerButton({
  text,
  label,
  compact = false,
}: VoiceSpeakerButtonProps) {
  const { t, isSpeaking, speak, stopSpeaking } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => (isSpeaking ? stopSpeaking() : speak(text))}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#D97706] font-bold transition active:scale-[0.98] ${
        isSpeaking
          ? "bg-[#D97706] text-white"
          : "bg-amber-50 text-[#92400E] hover:bg-amber-100"
      } ${compact ? "min-h-[44px] px-4 py-2 text-sm" : "min-h-[54px] w-full px-5 py-3 text-base"}`}
    >
      {isSpeaking ? (
        <>
          <Square className="h-5 w-5 fill-current" />
          <span>{t.common.stopAudio}</span>
        </>
      ) : (
        <>
          <Volume2 className="h-5 w-5" />
          <span>{label ?? t.common.listen}</span>
        </>
      )}
    </button>
  );
}
