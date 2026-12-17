"use client";

import { Delete } from "lucide-react";

interface PinPadProps {
  pin: string;
  onChange: (nextPin: string) => void;
  maxLength?: number;
  disabled?: boolean;
}

export function PinPad({
  pin,
  onChange,
  maxLength = 4,
  disabled = false,
}: PinPadProps) {
  const handleDigit = (digit: string) => {
    if (disabled || pin.length >= maxLength) return;
    onChange(pin + digit);
  };

  const handleBackspace = () => {
    if (disabled || pin.length === 0) return;
    onChange(pin.slice(0, -1));
  };

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

  return (
    <div className="mx-auto w-full max-w-[280px]">
      {/* PIN Dot Indicators */}
      <div className="mb-5 flex items-center justify-center gap-4">
        {Array.from({ length: maxLength }).map((_, idx) => {
          const filled = idx < pin.length;
          return (
            <div
              key={idx}
              className={`h-5 w-5 rounded-full border-2 transition ${
                filled
                  ? "border-[#14532D] bg-[#14532D] scale-110"
                  : "border-slate-300 bg-white"
              }`}
            />
          );
        })}
      </div>

      {/* Large 64px Touch Keypad */}
      <div className="grid grid-cols-3 gap-3">
        {digits.map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            onClick={() => handleDigit(d)}
            className="flex h-16 w-full items-center justify-center rounded-2xl border-2 border-slate-200 bg-white text-2xl font-bold text-[#1E293B] shadow-xs transition hover:border-[#14532D]/40 active:scale-95 disabled:opacity-50"
          >
            {d}
          </button>
        ))}

        <div />

        <button
          type="button"
          disabled={disabled}
          onClick={() => handleDigit("0")}
          className="flex h-16 w-full items-center justify-center rounded-2xl border-2 border-slate-200 bg-white text-2xl font-bold text-[#1E293B] shadow-xs transition hover:border-[#14532D]/40 active:scale-95 disabled:opacity-50"
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={handleBackspace}
          aria-label="Backspace"
          className="flex h-16 w-full items-center justify-center rounded-2xl border-2 border-slate-200 bg-slate-50 text-[#1E293B] shadow-xs transition hover:bg-slate-100 active:scale-95 disabled:opacity-50"
        >
          <Delete className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
