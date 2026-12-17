import Dexie, { type Table } from "dexie";
import type { CircuitId, CompactPranaProofPayload, PranaLabAttestation } from "@/lib/zk/types";
import type { FhirBundleDocument } from "@/lib/abdm/fhirTypes";

export interface VaultProfileRow {
  id: string; // "primary"
  abhaAddress: string;
  displayName: string;
  language: "hi" | "en";
  pinSaltB64: string;
  pinVerifierHashB64: string;
  encryptedMasterSecretB64: string;
  masterSecretIvB64: string;
  webauthnCredentialId?: string;
  createdAt: number;
}

export interface DecryptedHealthRecord {
  id: string;
  abhaAddress: string;
  claimSchema: CircuitId;
  issuerId: string;
  issuerName: string;
  issuerNameHi: string;
  issuedAt: number;
  fhirBundle: FhirBundleDocument;
  attestation: PranaLabAttestation;
}

export interface EncryptedHealthRecordRow {
  id: string;
  abhaAddress: string;
  claimSchema: CircuitId;
  issuerId: string;
  issuedAt: number;
  ciphertextB64: string;
  ivB64: string;
}

export interface StoredProofRow {
  id: string;
  recordId: string;
  circuitId: CircuitId;
  issuerName: string;
  issuerNameHi: string;
  claimLabelEn: string;
  claimLabelHi: string;
  hiddenLabelEn: string;
  hiddenLabelHi: string;
  qrString: string;
  payload: CompactPranaProofPayload;
  createdAt: number;
}

export interface ClinicAuditRow {
  id: string;
  verifiedAt: number;
  valid: boolean;
  circuitId: CircuitId;
  labName: string;
  labNameHi: string;
  claimSummaryEn: string;
  claimSummaryHi: string;
  verifierNonce: string;
}

export class PranaVaultDB extends Dexie {
  profile!: Table<VaultProfileRow, string>;
  records!: Table<EncryptedHealthRecordRow, string>;
  proofs!: Table<StoredProofRow, string>;
  clinicAudits!: Table<ClinicAuditRow, string>;

  constructor() {
    super("PranaHealthLockerDB");
    this.version(1).stores({
      profile: "id, abhaAddress",
      records: "id, abhaAddress, claimSchema, issuerId, issuedAt",
      proofs: "id, recordId, circuitId, createdAt",
    });
    this.version(2).stores({
      profile: "id, abhaAddress",
      records: "id, abhaAddress, claimSchema, issuerId, issuedAt",
      proofs: "id, recordId, circuitId, createdAt",
      clinicAudits: "id, verifiedAt, circuitId, valid",
    });
  }
}

export const db = new PranaVaultDB();
