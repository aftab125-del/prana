export type CircuitId = "disease_clearance" | "sugar_range" | "eligibility_check";

export type RecordTypeCode = 1 | 2 | 3;

export interface LabSignature {
  R8x: string;
  R8y: string;
  S: string;
}

export interface PranaLabAttestation {
  issuerId: string;
  issuerName: string;
  issuerNameHi: string;
  labAx: string;
  labAy: string;
  claimSchema: CircuitId;
  recordType: RecordTypeCode;
  patientSecretHash: string;
  metricValue: number;
  secondaryFlag: number;
  issuedAt: number;
  salt: string;
  claimHash: string;
  signature: LabSignature;
}

export interface Groth16Proof {
  pi_a: [string, string, string];
  pi_b: [[string, string], [string, string], [string, string]];
  pi_c: [string, string, string];
  protocol: string;
  curve: string;
}

export interface CompactPranaProofPayload {
  v: 1;
  c: CircuitId;
  issuerId: string;
  p: Groth16Proof;
  s: string[];
  ts: number;
}

export interface TrustedLabEntry {
  issuerId: string;
  name: string;
  nameHi: string;
  location: string;
  ax: string;
  ay: string;
  active: boolean;
}

export interface VerificationResult {
  valid: boolean;
  mathValid: boolean;
  trustedLab: TrustedLabEntry | null;
  policyValid: boolean;
  circuitId: CircuitId;
  claimSummaryEn: string;
  claimSummaryHi: string;
  hiddenSummaryEn: string;
  hiddenSummaryHi: string;
  issuedThresholdLabel: string;
  nullifier: string;
  verifierNonce: string;
  errorReason?: string;
}
