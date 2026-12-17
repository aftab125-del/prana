import type { FhirBundleDocument, FhirObservationResource } from "./fhirTypes";
import type { CircuitId } from "@/lib/zk/types";

export interface BuildFhirParams {
  bundleId: string;
  abhaAddress: string;
  patientName: string;
  birthYear: number;
  issuerName: string;
  claimSchema: CircuitId;
  metricValue: number;
  secondaryFlag: number;
  issuedIso: string;
}

export function buildAbdmDiagnosticBundle(params: BuildFhirParams): FhirBundleDocument {
  const patientId = `pat-${params.bundleId}`;
  const obsId = `obs-${params.bundleId}`;
  const reportId = `dr-${params.bundleId}`;

  let observation: FhirObservationResource;
  let reportTitle = "Laboratory Diagnostic Report";
  let loincCode = "11502-2";
  let conclusion = "";

  if (params.claimSchema === "sugar_range") {
    const pct = Number((params.metricValue / 10).toFixed(1));
    reportTitle = "HbA1c Diabetes Monitoring Report";
    loincCode = "4548-4";
    conclusion = `HbA1c measured at ${pct}% (${pct <= 6.5 ? "Controlled" : "Elevated"}).`;
    observation = {
      resourceType: "Observation",
      id: obsId,
      meta: { profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Observation"] },
      status: "final",
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "4548-4",
            display: "Hemoglobin A1c/Hemoglobin.total in Blood",
          },
        ],
        text: "HbA1c",
      },
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: params.issuedIso,
      valueQuantity: { value: pct, unit: "%" },
    };
  } else if (params.claimSchema === "disease_clearance") {
    const isClear = params.metricValue === 0;
    reportTitle = "Infectious & TB Screening Panel";
    loincCode = "4537-7";
    conclusion = isClear
      ? "Infectious / Tuberculosis screening result: Negative (Clear)."
      : "Infectious / Tuberculosis screening result: Positive (Requires follow-up).";
    observation = {
      resourceType: "Observation",
      id: obsId,
      meta: { profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Observation"] },
      status: "final",
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "4537-7",
            display: "Infectious Disease / TB Screening",
          },
        ],
        text: "TB / Infectious Clearance",
      },
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: params.issuedIso,
      valueCodeableConcept: {
        coding: [
          {
            system: "http://snomed.info/sct",
            code: isClear ? "260385009" : "10828004",
            display: isClear ? "Negative" : "Positive",
          },
        ],
        text: isClear ? "Negative" : "Positive",
      },
    };
  } else {
    const immunized = params.secondaryFlag === 1;
    reportTitle = "Immunization & Age Verification Record";
    loincCode = "82774-1";
    conclusion = `Birth Year ${params.birthYear}; Immunization Status: ${
      immunized ? "Complete" : "Pending"
    }.`;
    observation = {
      resourceType: "Observation",
      id: obsId,
      meta: { profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Observation"] },
      status: "final",
      code: {
        coding: [
          {
            system: "http://loinc.org",
            code: "82774-1",
            display: "Immunization & Adult Eligibility Record",
          },
        ],
        text: "Adult Immunization Status",
      },
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: params.issuedIso,
      valueCodeableConcept: {
        coding: [
          {
            system: "http://snomed.info/sct",
            code: immunized ? "171279008" : "171258006",
            display: immunized ? "Immunization up to date" : "Immunization incomplete",
          },
        ],
        text: immunized ? "Fully Immunized" : "Incomplete",
      },
    };
  }

  return {
    resourceType: "Bundle",
    id: params.bundleId,
    meta: {
      profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DiagnosticReportRecord"],
    },
    type: "document",
    timestamp: params.issuedIso,
    entry: [
      {
        fullUrl: `Composition/comp-${params.bundleId}`,
        resource: {
          resourceType: "Composition",
          id: `comp-${params.bundleId}`,
          status: "final",
          title: reportTitle,
          date: params.issuedIso,
          author: [{ display: params.issuerName }],
          subject: { reference: `Patient/${patientId}` },
        },
      },
      {
        fullUrl: `Patient/${patientId}`,
        resource: {
          resourceType: "Patient",
          id: patientId,
          meta: { profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/Patient"] },
          identifier: [{ system: "https://healthid.abdm.gov.in", value: params.abhaAddress }],
          name: [{ text: params.patientName }],
          birthDate: `${params.birthYear}-01-01`,
        },
      },
      {
        fullUrl: `DiagnosticReport/${reportId}`,
        resource: {
          resourceType: "DiagnosticReport",
          id: reportId,
          meta: {
            profile: ["https://nrces.in/ndhm/fhir/r4/StructureDefinition/DiagnosticReportLab"],
          },
          status: "final",
          category: [
            {
              coding: [
                {
                  system: "http://terminology.hl7.org/CodeSystem/v2-0074",
                  code: "LAB",
                  display: "Laboratory",
                },
              ],
            },
          ],
          code: {
            coding: [{ system: "http://loinc.org", code: loincCode, display: reportTitle }],
            text: reportTitle,
          },
          subject: { reference: `Patient/${patientId}` },
          effectiveDateTime: params.issuedIso,
          issued: params.issuedIso,
          performer: [{ display: params.issuerName }],
          result: [{ reference: `Observation/${obsId}` }],
          conclusion,
        },
      },
      {
        fullUrl: `Observation/${obsId}`,
        resource: observation,
      },
    ],
  };
}
