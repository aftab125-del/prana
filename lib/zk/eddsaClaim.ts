import { buildEddsa, buildPoseidon } from "circomlibjs";
import type { LabSignature, RecordTypeCode } from "./types";

let poseidonPromise: ReturnType<typeof buildPoseidon> | null = null;
let eddsaPromise: ReturnType<typeof buildEddsa> | null = null;

async function getPoseidon() {
  if (!poseidonPromise) {
    poseidonPromise = buildPoseidon();
  }
  return poseidonPromise;
}

async function getEddsa() {
  if (!eddsaPromise) {
    eddsaPromise = buildEddsa();
  }
  return eddsaPromise;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function stringToFieldBigInt(input: string): bigint {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(input);
  let acc = BigInt(0);
  for (let i = 0; i < Math.min(bytes.length, 30); i++) {
    acc = (acc << BigInt(8)) + BigInt(bytes[i]);
  }
  return acc;
}

export async function derivePatientSecretHash(
  abhaAddress: string,
  patientSecretHex: string
): Promise<string> {
  const poseidon = await getPoseidon();
  const abhaNum = stringToFieldBigInt(abhaAddress);
  const secretNum = BigInt("0x" + patientSecretHex.slice(0, 32));
  const hash = poseidon([abhaNum, secretNum]);
  return poseidon.F.toObject(hash).toString();
}

export async function derivePublicKeyFromHex(
  privateKeyHex: string
): Promise<{ ax: string; ay: string }> {
  const eddsa = await getEddsa();
  const pub = eddsa.prv2pub(hexToBytes(privateKeyHex));
  return {
    ax: eddsa.F.toObject(pub[0]).toString(),
    ay: eddsa.F.toObject(pub[1]).toString(),
  };
}

export async function signHealthClaim(params: {
  labPrivateKeyHex: string;
  patientSecretHash: string;
  recordType: RecordTypeCode;
  metricValue: number;
  secondaryFlag: number;
  issuedAt: number;
  salt: string;
}): Promise<{ claimHash: string; signature: LabSignature; ax: string; ay: string }> {
  const poseidon = await getPoseidon();
  const eddsa = await getEddsa();

  const prvKey = hexToBytes(params.labPrivateKeyHex);
  const pub = eddsa.prv2pub(prvKey);

  const msgHash = poseidon([
    BigInt(params.patientSecretHash),
    BigInt(params.recordType),
    BigInt(params.metricValue),
    BigInt(params.secondaryFlag),
    BigInt(params.issuedAt),
    BigInt(params.salt),
  ]);

  const sig = eddsa.signPoseidon(prvKey, msgHash);

  return {
    claimHash: poseidon.F.toObject(msgHash).toString(),
    ax: eddsa.F.toObject(pub[0]).toString(),
    ay: eddsa.F.toObject(pub[1]).toString(),
    signature: {
      R8x: eddsa.F.toObject(sig.R8[0]).toString(),
      R8y: eddsa.F.toObject(sig.R8[1]).toString(),
      S: sig.S.toString(),
    },
  };
}
