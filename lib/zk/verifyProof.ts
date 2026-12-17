import * as snarkjs from "snarkjs";
import type {
  CircuitId,
  CompactPranaProofPayload,
  TrustedLabEntry,
  VerificationResult,
} from "./types";

const vkeyCache = new Map<CircuitId, unknown>();

async function loadVerificationKey(circuitId: CircuitId): Promise<unknown> {
  if (vkeyCache.has(circuitId)) {
    return vkeyCache.get(circuitId);
  }
  const res = await fetch(`/zk/${circuitId}_vkey.json`);
  if (!res.ok) {
    throw new Error(`Unable to load verification key for ${circuitId}`);
  }
  const vkey = await res.json();
  vkeyCache.set(circuitId, vkey);
  return vkey;
}

export async function verifyPranaProof(
  payload: CompactPranaProofPayload,
  trustedLabs: TrustedLabEntry[]
): Promise<VerificationResult> {
  const vkey = await loadVerificationKey(payload.c);
  const s = payload.s;

  let mathValid = false;
  try {
    mathValid = await snarkjs.groth16.verify(vkey, s, payload.p);
  } catch {
    mathValid = false;
  }

  // Public signals layout:
  // disease_clearance: [0]=nullifier, [1]=labAx, [2]=labAy, [3]=expectedRecordType, [4]=minIssuedAt, [5]=verifierNonce
  // sugar_range:       [0]=nullifier, [1]=labAx, [2]=labAy, [3]=expectedRecordType, [4]=maxThreshold, [5]=minIssuedAt, [6]=verifierNonce
  // eligibility_check: [0]=nullifier, [1]=labAx, [2]=labAy, [3]=expectedRecordType, [4]=maxBirthYear, [5]=minIssuedAt, [6]=verifierNonce
  const nullifier = s[0] ?? "";
  const labAx = s[1] ?? "";
  const labAy = s[2] ?? "";
  const expectedRecordType = Number(s[3] ?? 0);

  const trustedLab =
    trustedLabs.find(
      (lab) => lab.active && lab.ax === labAx && lab.ay === labAy
    ) ?? null;

  let policyValid = false;
  let claimSummaryEn = "";
  let claimSummaryHi = "";
  let hiddenSummaryEn = "";
  let hiddenSummaryHi = "";
  let issuedThresholdLabel = "";
  let verifierNonce = "";

  if (payload.c === "disease_clearance") {
    verifierNonce = s[5] ?? "";
    policyValid = expectedRecordType === 2;
    claimSummaryEn = "Infectious / TB Screening: Negative (Clear)";
    claimSummaryHi = "संक्रमण / टीबी जांच: सुरक्षित (नेगेटिव)";
    hiddenSummaryEn = "Test date, ABHA ID, blood sugar & all other medical records";
    hiddenSummaryHi = "जांच की तारीख, आभा आईडी, शुगर और बाकी सभी रिपोर्ट";
    issuedThresholdLabel = "Status == Negative (0)";
  } else if (payload.c === "sugar_range") {
    const maxThreshold = Number(s[4] ?? 0);
    verifierNonce = s[6] ?? "";
    policyValid = expectedRecordType === 1 && maxThreshold > 0 && maxThreshold <= 65;
    const pct = (maxThreshold / 10).toFixed(1);
    claimSummaryEn = `Blood Sugar (HbA1c) Controlled (<= ${pct}%)`;
    claimSummaryHi = `ब्लड शुगर नियंत्रण में है (<= ${pct}%)`;
    hiddenSummaryEn = "Exact HbA1c percentage, TB history, birth date & full file";
    hiddenSummaryHi = "सटीक शुगर नंबर, टीबी इतिहास, जन्मतिथि और पूरी फाइल";
    issuedThresholdLabel = `HbA1c <= ${pct}%`;
  } else if (payload.c === "eligibility_check") {
    const maxBirthYear = Number(s[4] ?? 0);
    verifierNonce = s[6] ?? "";
    const minEligibleYear = new Date().getFullYear() - 18;
    policyValid = expectedRecordType === 3 && maxBirthYear <= minEligibleYear;
    claimSummaryEn = "Age 18+ & Immunization Verified";
    claimSummaryHi = "उम्र 18+ और टीकाकरण प्रमाणित है";
    hiddenSummaryEn = "Exact date of birth, ABHA number & unrelated lab reports";
    hiddenSummaryHi = "सटीक जन्मतिथि, आभा नंबर और अन्य मेडिकल रिपोर्ट";
    issuedThresholdLabel = `Born <= ${maxBirthYear} & Immunized`;
  }

  const valid = mathValid && trustedLab !== null && policyValid;

  let errorReason: string | undefined;
  if (!mathValid) {
    errorReason = "Cryptographic proof verification failed or proof was tampered.";
  } else if (!trustedLab) {
    errorReason = "Lab public key is not in the Trusted ABDM Lab Registry.";
  } else if (!policyValid) {
    errorReason = "Proof policy parameters do not meet clinic verification rules.";
  }

  return {
    valid,
    mathValid,
    trustedLab,
    policyValid,
    circuitId: payload.c,
    claimSummaryEn,
    claimSummaryHi,
    hiddenSummaryEn,
    hiddenSummaryHi,
    issuedThresholdLabel,
    nullifier,
    verifierNonce,
    errorReason,
  };
}
