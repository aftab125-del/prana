import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as snarkjs from "snarkjs";
import { DEMO_LABS } from "../../lib/abdm/labKeys";
import { derivePatientSecretHash, signHealthClaim } from "../../lib/zk/eddsaClaim";
import type { CircuitId } from "../../lib/zk/types";

const ZK_DIR = path.join(process.cwd(), "public", "zk");

async function proveAndVerify(
  circuitId: CircuitId,
  input: Record<string, string | number>
) {
  const wasmPath = path.join(ZK_DIR, `${circuitId}.wasm`);
  const zkeyPath = path.join(ZK_DIR, `${circuitId}_final.zkey`);
  const vkey = JSON.parse(
    fs.readFileSync(path.join(ZK_DIR, `${circuitId}_vkey.json`), "utf8")
  );

  const { proof, publicSignals } = await snarkjs.groth16.fullProve(
    input,
    wasmPath,
    zkeyPath
  );
  const ok = await snarkjs.groth16.verify(vkey, publicSignals, proof);
  return { proof, publicSignals, ok, vkey };
}

async function runTests() {
  const lab = DEMO_LABS[0];
  const patientSecretHash = await derivePatientSecretHash(
    "ramesh.rampur@abdm",
    "a1b2c3d4e5f60718293a4b5c6d7e8f90"
  );
  const issuedAt = Math.floor(Date.now() / 1000);
  const minIssuedAt = issuedAt - 86400 * 30;
  const salt = "9876543210987654321";

  // 1. Disease clearance PASS
  {
    const signed = await signHealthClaim({
      labPrivateKeyHex: lab.privateKeyHex,
      patientSecretHash,
      recordType: 2,
      metricValue: 0,
      secondaryFlag: 0,
      issuedAt,
      salt,
    });
    const res = await proveAndVerify("disease_clearance", {
      labAx: signed.ax,
      labAy: signed.ay,
      expectedRecordType: 2,
      minIssuedAt,
      verifierNonce: "123456",
      patientSecretHash,
      recordType: 2,
      statusValue: 0,
      secondaryFlag: 0,
      issuedAt,
      salt,
      S: signed.signature.S,
      R8x: signed.signature.R8x,
      R8y: signed.signature.R8y,
    });
    assert.equal(res.ok, true, "disease_clearance valid proof should verify");
    // Tamper check
    const tampered = [...res.publicSignals];
    tampered[5] = "999999";
    const tamperedOk = await snarkjs.groth16.verify(res.vkey, tampered, res.proof);
    assert.equal(tamperedOk, false, "tampered publicSignals must fail verification");
    console.log("PASS: disease_clearance (valid + tamper rejected)");
  }

  // 2. Sugar range PASS (5.9% <= 6.5%) & FAIL (8.4% <= 6.5%)
  {
    const signedOk = await signHealthClaim({
      labPrivateKeyHex: lab.privateKeyHex,
      patientSecretHash,
      recordType: 1,
      metricValue: 59,
      secondaryFlag: 0,
      issuedAt,
      salt,
    });
    const res = await proveAndVerify("sugar_range", {
      labAx: signedOk.ax,
      labAy: signedOk.ay,
      expectedRecordType: 1,
      maxThreshold: 65,
      minIssuedAt,
      verifierNonce: "223344",
      patientSecretHash,
      recordType: 1,
      hba1cScaled: 59,
      secondaryFlag: 0,
      issuedAt,
      salt,
      S: signedOk.signature.S,
      R8x: signedOk.signature.R8x,
      R8y: signedOk.signature.R8y,
    });
    assert.equal(res.ok, true, "sugar_range 5.9% <= 6.5% should verify");

    const signedHigh = await signHealthClaim({
      labPrivateKeyHex: lab.privateKeyHex,
      patientSecretHash,
      recordType: 1,
      metricValue: 84,
      secondaryFlag: 0,
      issuedAt,
      salt,
    });
    let failedAsExpected = false;
    try {
      await proveAndVerify("sugar_range", {
        labAx: signedHigh.ax,
        labAy: signedHigh.ay,
        expectedRecordType: 1,
        maxThreshold: 65,
        minIssuedAt,
        verifierNonce: "223344",
        patientSecretHash,
        recordType: 1,
        hba1cScaled: 84,
        secondaryFlag: 0,
        issuedAt,
        salt,
        S: signedHigh.signature.S,
        R8x: signedHigh.signature.R8x,
        R8y: signedHigh.signature.R8y,
      });
    } catch {
      failedAsExpected = true;
    }
    assert.equal(failedAsExpected, true, "sugar_range 8.4% <= 6.5% must fail witness generation");
    console.log("PASS: sugar_range (5.9% pass + 8.4% rejected)");
  }

  // 3. Eligibility check PASS (1992 <= 2008 & immunized == 1)
  {
    const signedElig = await signHealthClaim({
      labPrivateKeyHex: lab.privateKeyHex,
      patientSecretHash,
      recordType: 3,
      metricValue: 1992,
      secondaryFlag: 1,
      issuedAt,
      salt,
    });
    const res = await proveAndVerify("eligibility_check", {
      labAx: signedElig.ax,
      labAy: signedElig.ay,
      expectedRecordType: 3,
      maxBirthYear: 2008,
      minIssuedAt,
      verifierNonce: "556677",
      patientSecretHash,
      recordType: 3,
      birthYear: 1992,
      immunizedFlag: 1,
      issuedAt,
      salt,
      S: signedElig.signature.S,
      R8x: signedElig.signature.R8x,
      R8y: signedElig.signature.R8y,
    });
    assert.equal(res.ok, true, "eligibility_check 1992 & immunized should verify");
    console.log("PASS: eligibility_check (18+ & immunized verified)");
  }

  process.exit(0);
}

runTests().catch((err) => {
  console.error("Circuit test failed:", err);
  process.exit(1);
});
