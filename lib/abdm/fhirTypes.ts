export interface FhirCoding {
  system: string;
  code: string;
  display: string;
}

export interface FhirReference {
  reference: string;
  display?: string;
}

export interface FhirPatientResource {
  resourceType: "Patient";
  id: string;
  meta: { profile: string[] };
  identifier: Array<{ system: string; value: string }>;
  name: Array<{ text: string }>;
  birthDate: string;
}

export interface FhirObservationResource {
  resourceType: "Observation";
  id: string;
  meta: { profile: string[] };
  status: "final";
  code: { coding: FhirCoding[]; text: string };
  subject: FhirReference;
  effectiveDateTime: string;
  valueQuantity?: { value: number; unit: string };
  valueCodeableConcept?: { coding: FhirCoding[]; text: string };
}

export interface FhirDiagnosticReportLab {
  resourceType: "DiagnosticReport";
  id: string;
  meta: { profile: string[] };
  status: "final";
  category: Array<{ coding: FhirCoding[] }>;
  code: { coding: FhirCoding[]; text: string };
  subject: FhirReference;
  effectiveDateTime: string;
  issued: string;
  performer: Array<{ display: string }>;
  result: FhirReference[];
  conclusion: string;
}

export interface FhirBundleDocument {
  resourceType: "Bundle";
  id: string;
  meta: { profile: string[] };
  type: "document";
  timestamp: string;
  entry: Array<{
    fullUrl: string;
    resource:
      | FhirPatientResource
      | FhirDiagnosticReportLab
      | FhirObservationResource
      | Record<string, unknown>;
  }>;
}
