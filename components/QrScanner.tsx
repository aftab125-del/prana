"use client";

import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";
import { CameraOff } from "lucide-react";

interface QrScannerProps {
  onScanSuccess: (decodedText: string) => void;
}

export function QrScanner({ onScanSuccess }: QrScannerProps) {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);
  const callbackRef = useRef(onScanSuccess);
  callbackRef.current = onScanSuccess;
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    try {
      const scanner = new Html5QrcodeScanner(
        "prana-qr-reader",
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          rememberLastUsedCamera: true,
        },
        false
      );
      scannerRef.current = scanner;
      scanner.render(
        (decodedText) => {
          if (mounted) {
            callbackRef.current(decodedText);
          }
        },
        () => {
          // Ignore routine frame decode misses
        }
      );
    } catch (err) {
      setCameraError(
        err instanceof Error ? err.message : "Camera unavailable on this device"
      );
    }

    return () => {
      mounted = false;
      if (scannerRef.current) {
        scannerRef.current.clear().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, []);

  if (cameraError) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-[#64748B]">
        <CameraOff className="mb-2 h-8 w-8 text-slate-400" />
        <p>{cameraError}</p>
      </div>
    );
  }

  return (
    <div
      id="prana-qr-reader"
      className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white"
    />
  );
}
