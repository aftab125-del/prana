import type { FhirBundleDocument } from "@/lib/abdm/fhirTypes";
import type { CircuitId, PranaLabAttestation } from "@/lib/zk/types";

export interface IssuedInboxItem {
  id: string;
  abhaAddress: string;
  patientName: string;
  claimSchema: CircuitId;
  fhirBundle: FhirBundleDocument;
  attestation: PranaLabAttestation;
}

const globalStore = globalThis as unknown as {
  __pranaInbox?: Map<string, IssuedInboxItem[]>;
};

export function getInboxMap(): Map<string, IssuedInboxItem[]> {
  if (!globalStore.__pranaInbox) {
    globalStore.__pranaInbox = new Map<string, IssuedInboxItem[]>();
  }
  return globalStore.__pranaInbox;
}
