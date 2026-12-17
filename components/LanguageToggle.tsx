"use client";

import { Languages } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";

export function LanguageToggle() {
  const { lang, setLang } = useTranslation();

  return (
    <div
      className="inline-flex items-center rounded-full border-2 border-[#90CAF9] bg-white p-1 shadow-xs"
      role="group"
      aria-label="Language switch"
    >
      <Languages className="ml-2 mr-1.5 h-4 w-4 text-[#0D47A1]" />
      <button
        type="button"
        onClick={() => setLang("hi")}
        className={`min-h-[36px] rounded-full px-3 text-sm font-bold transition ${
          lang === "hi"
            ? "bg-[#0D47A1] text-white"
            : "text-[#0F172A] hover:bg-[#E3F2FD]"
        }`}
      >
        हिंदी
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`min-h-[36px] rounded-full px-3 text-sm font-bold transition ${
          lang === "en"
            ? "bg-[#0D47A1] text-white"
            : "text-[#0F172A] hover:bg-[#E3F2FD]"
        }`}
      >
        English
      </button>
    </div>
  );
}
