import { NextRequest, NextResponse } from "next/server";
import { buildAbdmDiagnosticBundle } from "@/lib/abdm/buildFhirBundle";
import { DEMO_LABS } from "@/lib/abdm/labKeys";
import { signHealthClaim } from "@/lib/zk/eddsaClaim";
import { getInboxMap, type IssuedInboxItem } from "@/lib/abdm/inboxStore";
import type { CircuitId, PranaLabAttestation, RecordTypeCode } from "@/lib/zk/types";

function randomSaltDecimal(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let val = BigInt(0);
  for (const b of bytes) {
    val = (val << BigInt(8)) + BigInt(b);
  }
  return val.toString();
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      issuerId?: string;
      abhaAddress: string;
      patientName: string;
      patientSecretHash: string;
      claimSchema: CircuitId;
      metricValue: number;
      secondaryFlag?: number;
      birthYear?: number;
    };

    if (!body.abhaAddress || !body.patientSecretHash || !body.claimSchema) {
      return NextResponse.json(
        { error: "Missing abhaAddress, patientSecretHash, or claimSchema" },
        { status: 400 }
      );
    }

    const lab =
      DEMO_LABS.find((l) => l.issuerId === body.issuerId) ?? DEMO_LABS[0];

    const recordType: RecordTypeCode =
      body.claimSchema === "sugar_range"
        ? 1
        : body.claimSchema === "disease_clearance"
          ? 2
          : 3;

    const issuedAt = Math.floor(Date.now() / 1000);
    const issuedIso = new Date(issuedAt * 1000).toISOString();
    const salt = randomSaltDecimal();
    const secondaryFlag = body.secondaryFlag ?? 0;

    const signed = await signHealthClaim({
      labPrivateKeyHex: lab.privateKeyHex,
      patientSecretHash: body.patientSecretHash,
      recordType,
      metricValue: body.metricValue,
      secondaryFlag,
      issuedAt,
      salt,
    });

    const bundleId = `${body.claimSchema}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const fhirBundle = buildAbdmDiagnosticBundle({
      bundleId,
      abhaAddress: body.abhaAddress,
      patientName: body.patientName || "Citizen",
      birthYear: body.birthYear ?? (body.claimSchema === "eligibility_check" ? body.metricValue : 1992),
      issuerName: lab.name,
      claimSchema: body.claimSchema,
      metricValue: body.metricValue,
      secondaryFlag,
      issuedIso,
    });

    const attestation: PranaLabAttestation = {
      issuerId: lab.issuerId,
      issuerName: lab.name,
      issuerNameHi: lab.nameHi,
      labAx: signed.ax,
      labAy: signed.ay,
      claimSchema: body.claimSchema,
      recordType,
      patientSecretHash: body.patientSecretHash,
      metricValue: body.metricValue,
      secondaryFlag,
      issuedAt,
      salt,
      claimHash: signed.claimHash,
      signature: signed.signature,
    };

    const item: IssuedInboxItem = {
      id: bundleId,
      abhaAddress: body.abhaAddress,
      patientName: body.patientName || "Citizen",
      claimSchema: body.claimSchema,
      fhirBundle,
      attestation,
    };

    const inbox = getInboxMap();
    const existing = inbox.get(body.abhaAddress) ?? [];
    inbox.set(body.abhaAddress, [item, ...existing]);

    return NextResponse.json({ item });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to issue ABDM record";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
