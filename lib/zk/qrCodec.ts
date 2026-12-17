import { deflateSync, inflateSync } from "fflate";
import type { CircuitId, CompactPranaProofPayload, Groth16Proof } from "./types";

const PREFIX = "PRANA1:";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64u: string): Uint8Array {
  const pad = b64u.length % 4 === 0 ? "" : "=".repeat(4 - (b64u.length % 4));
  const b64 = b64u.replace(/-/g, "+").replace(/_/g, "/") + pad;
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

interface WireTuple {
  v: 1;
  c: CircuitId;
  i: string;
  ts: number;
  a: [string, string];
  b: [[string, string], [string, string]];
  cp: [string, string];
  s: string[];
}

export function encodeProofToQrString(payload: CompactPranaProofPayload): string {
  const tuple: WireTuple = {
    v: 1,
    c: payload.c,
    i: payload.issuerId,
    ts: payload.ts,
    a: [payload.p.pi_a[0], payload.p.pi_a[1]],
    b: [
      [payload.p.pi_b[0][0], payload.p.pi_b[0][1]],
      [payload.p.pi_b[1][0], payload.p.pi_b[1][1]],
    ],
    cp: [payload.p.pi_c[0], payload.p.pi_c[1]],
    s: payload.s,
  };
  const jsonBytes = new TextEncoder().encode(JSON.stringify(tuple));
  const compressed = deflateSync(jsonBytes, { level: 9 });
  return PREFIX + toBase64Url(compressed);
}

export function decodeProofFromQrString(raw: string): CompactPranaProofPayload {
  const trimmed = raw.trim();

  if (trimmed.startsWith("{")) {
    const parsed = JSON.parse(trimmed) as CompactPranaProofPayload;
    if (!parsed.c || !parsed.p || !Array.isArray(parsed.s)) {
      throw new Error("Invalid Prana proof JSON");
    }
    return parsed;
  }

  if (!trimmed.startsWith(PREFIX)) {
    throw new Error("Unrecognized QR format (expected PRANA1: prefix)");
  }

  const compressed = fromBase64Url(trimmed.slice(PREFIX.length));
  const jsonBytes = inflateSync(compressed);
  const tuple = JSON.parse(new TextDecoder().decode(jsonBytes)) as WireTuple;

  const proof: Groth16Proof = {
    pi_a: [tuple.a[0], tuple.a[1], "1"],
    pi_b: [
      [tuple.b[0][0], tuple.b[0][1]],
      [tuple.b[1][0], tuple.b[1][1]],
      ["1", "0"],
    ],
    pi_c: [tuple.cp[0], tuple.cp[1], "1"],
    protocol: "groth16",
    curve: "bn128",
  };

  return {
    v: 1,
    c: tuple.c,
    issuerId: tuple.i,
    p: proof,
    s: tuple.s,
    ts: tuple.ts,
  };
}
