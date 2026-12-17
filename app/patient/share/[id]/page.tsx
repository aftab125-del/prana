"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db, type StoredProofRow } from "@/lib/vault/db";
import { ProofQRCard } from "@/components/ProofQRCard";
import { useTranslation } from "@/lib/i18n/useTranslation";

export default function ShareProofPage() {
  const params = useParams<{ id: string }>();
  const { t } = useTranslation();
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
    <div className="mx-auto max-w-md space-y-4">
      <Link
        href="/patient/vault"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#1E293B]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>{t.common.back}</span>
      </Link>

      {loading ? (
        <div className="rounded-3xl bg-white p-8 text-center font-bold text-[#64748B]">
          {t.common.loading}
        </div>
      ) : proofRow ? (
        <ProofQRCard proofRow={proofRow} />
      ) : (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-center font-bold text-[#B91C1C]">
          Proof pass not found on this device.
        </div>
      )}
    </div>
  );
}
