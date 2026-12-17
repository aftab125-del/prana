# Prana (प्राण) — Zero-Knowledge Cryptography & Circom 2 Specification

## 1. Why BabyJubJub EdDSA + Poseidon + Groth16?

Standard ABDM/JWT signatures use RSA-2048 or ECDSA (secp256r1) over SHA-256. Verifying RSA/SHA-256 inside a ZK circuit requires **100,000+ to 1,000,000+ R1CS constraints**, making mobile browser proving take 30–90 seconds or crash low-RAM village phones.

By using **ZK-friendly primitives** (`Poseidon` hash + `BabyJubJub` EdDSA) at the Lab Issuer (HIP) attestation boundary:
- Total constraints per circuit: **~4,500–6,500 R1CS constraints**.
- Fits easily inside **`powersOfTau28_hez_final_14.ptau`** ($2^{14} = 16,384$ constraints, ~18 MB download).
- Browser `.wasm` + `.zkey` size per circuit: **~2–3 MB** (cached once by PWA Service Worker).
- Browser proving time via Web Worker: **~0.8 to 2.0 seconds** even on mid-range mobile devices!

---

## 2. Cryptographic Data & Signature Model

Every signed health record contains a structured numeric claim tuple issued by an ABDM Lab (HIP):

| Field | Type | Encoding Example |
| :--- | :--- | :--- |
| `patientSecretHash` | Field element | `Poseidon(abhaIdBigInt, patientSecret)` — binds record to patient without revealing ABHA |
| `recordType` | Integer | `1 = Sugar/HbA1c`, `2 = Infectious Clearance`, `3 = Age & Immunization` |
| `metricValue` | Integer | `59` (HbA1c `5.9% * 10`), OR `0` (TB Negative), OR `1992` (Birth Year) |
| `secondaryFlag` | Integer | `1` (Immunized = True), `0` (Unused / Negative) |
| `issuedAt` | Unix Epoch (days/sec) | `1797523200` (allows expiry / freshness checks in ZK) |
| `salt` | Random 128-bit BigInt | Lab-generated blinding salt preventing brute-force rainbow attacks on small ranges |

### Lab Signature Equation
```text
claimHash = Poseidon([patientSecretHash, recordType, metricValue, secondaryFlag, issuedAt, salt])
signature = EdDSA_BabyJubJub_SignPoseidon(labPrivateKey, claimHash)  -> (R8x, R8y, S)
```
The Lab publishes its public key `(Ax, Ay)` in the **Trusted ABDM Lab Registry**.

---

## 3. Circuit Specifications (Circom 2.1+)

We design **3 focused, fast circuits** (or 1 unified parameterized circuit — 3 small circuits keeps each `.zkey` tiny and auditable for a hackathon).

### Circuit 1: `disease_clearance.circom` (Stigma-Free Clearance)
**Proves:** *"A trusted Lab signed a record for this patient showing Infectious/TB/HIV screening = Negative (`0`), issued after `minIssuedAt`, without revealing patient ID, exact test date, or any other medical records."*

```circom
pragma circom 2.1.6;

include "../node_modules/circomlib/circuits/poseidon.circom";
include "../node_modules/circomlib/circuits/eddsaposeidon.circom";
include "../node_modules/circomlib/circuits/comparators.circom";

template DiseaseClearance() {
    // Public Inputs
    signal input labAx;
    signal input labAy;
    signal input expectedRecordType; // e.g., 2
    signal input minIssuedAt;        // Freshness threshold
    signal input verifierNonce;      // Anti-replay challenge from clinic/session

    // Private Witness Inputs
    signal input patientSecretHash;
    signal input recordType;
    signal input statusValue;        // Must be 0 (Negative / Clear)
    signal input secondaryFlag;
    signal input issuedAt;
    signal input salt;
    signal input S;
    signal input R8x;
    signal input R8y;

    // Public Output
    signal output nullifier;         // Prevents cross-session tracking while binding nonce

    // 1. Verify status is strictly Negative (0) and matches recordType
    statusValue === 0;
    recordType === expectedRecordType;

    // 2. Verify record is not expired / issued after minIssuedAt
    component gteDate = GreaterEqThan(64);
    gteDate.in[0] <== issuedAt;
    gteDate.in[1] <== minIssuedAt;
    gteDate.out === 1;

    // 3. Reconstruct Poseidon claim hash
    component hasher = Poseidon(6);
    hasher.inputs[0] <== patientSecretHash;
    hasher.inputs[1] <== recordType;
    hasher.inputs[2] <== statusValue;
    hasher.inputs[3] <== secondaryFlag;
    hasher.inputs[4] <== issuedAt;
    hasher.inputs[5] <== salt;

    // 4. Verify Lab's EdDSA signature over claimHash
    component sigVerifier = EdDSAPoseidonVerifier();
    sigVerifier.enabled <== 1;
    sigVerifier.Ax <== labAx;
    sigVerifier.Ay <== labAy;
    sigVerifier.S <== S;
    sigVerifier.R8x <== R8x;
    sigVerifier.R8y <== R8y;
    sigVerifier.M <== hasher.out;

    // 5. Bind proof to verifierNonce (prevents unused-signal stripping & replay)
    component nullHash = Poseidon(2);
    nullHash.inputs[0] <== patientSecretHash;
    nullHash.inputs[1] <== verifierNonce;
    nullifier <== nullHash.out;
}

component main {public [labAx, labAy, expectedRecordType, minIssuedAt, verifierNonce]} = DiseaseClearance();
```

---

### Circuit 2: `sugar_range.circom` (HbA1c Range Proof)
**Proves:** *"Patient's signed HbA1c value (`metricValue`) is `<= maxThreshold` (e.g. `<= 65` representing `6.5%`), without exposing the exact HbA1c value or other records."*

- **Private inputs:** `patientSecretHash, recordType, hba1cScaled, secondaryFlag, issuedAt, salt, S, R8x, R8y`
- **Public inputs:** `labAx, labAy, expectedRecordType (1), maxThreshold (65), minIssuedAt, verifierNonce`
- **Core Constraint:**
  ```circom
  component lteSugar = LessEqThan(16);
  lteSugar.in[0] <== hba1cScaled;
  lteSugar.in[1] <== maxThreshold;
  lteSugar.out === 1;
  ```
- **Demo Wow Factor:** In the Lab simulator, set HbA1c = `5.9%` (`59`) -> Proof succeeds! Change Lab record to `8.4%` (`84`) -> Circuit rejects witness generation (`Assert Failed` -> friendly UI explains *"Your sugar is above 6.5%, so a 'Controlled' seal cannot be created"*).

---

### Circuit 3: `eligibility_check.circom` (Age 18+ & Immunization Proof)
**Proves:** *"Patient's `birthYear <= currentYear - 18` AND `immunizedFlag == 1`, without revealing birth year, exact date of birth, or ABHA identity."*

- **Public inputs:** `labAx, labAy, expectedRecordType (3), maxBirthYear (e.g. 2008), minIssuedAt, verifierNonce`
- **Core Constraints:**
  ```circom
  secondaryFlag === 1; // Fully immunized
  component lteAge = LessEqThan(16);
  lteAge.in[0] <== birthYear;
  lteAge.in[1] <== maxBirthYear;
  lteAge.out === 1;
  ```

---

## 4. Trusted Setup & Artifact Compilation Pipeline

Run once during setup (and commit the resulting `.wasm`, `.zkey`, and `verification_key.json` into `public/zk/` for hackathon reproducibility):

```powershell
# 1. Compile circuit
circom circuits/sugar_range.circom --r1cs --wasm --sym -o circuits/build

# 2. Groth16 Phase 2 setup using Polygon Hermez Powers of Tau (2^14)
npx snarkjs groth16 setup circuits/build/sugar_range.r1cs circuits/ptau/powersOfTau28_hez_final_14.ptau circuits/build/sugar_range_0000.zkey

# 3. Contribute hackathon ceremony entropy
npx snarkjs zkey contribute circuits/build/sugar_range_0000.zkey public/zk/sugar_range_final.zkey --name="Prana Hackathon Contributor" -v -e="prana-abdm-zk-entropy-2026"

# 4. Export verification key
npx snarkjs zkey export verificationkey public/zk/sugar_range_final.zkey public/zk/sugar_range_vkey.json

# 5. Copy witness WASM to public/zk/
Copy-Item circuits/build/sugar_range_js/sugar_range.wasm public/zk/sugar_range.wasm
```

---

## 5. Browser Proving & Verification Contract

### Prover Web Worker (`workers/zkProver.worker.ts`)
Runs `snarkjs.groth16.fullProve` off the main UI thread so animations and Hindi voice prompts never stutter:
```ts
const { proof, publicSignals } = await snarkjs.groth16.fullProve(
  circuitInputs,
  `/zk/${circuitId}.wasm`,
  `/zk/${circuitId}_final.zkey`
);
```

### Clinic Verification Check (`lib/zk/verifyProof.ts`)
Verification must validate **three** things (not just `groth16.verify`!):
1. **Cryptographic Validity:** `await snarkjs.groth16.verify(vKey, publicSignals, proof) === true`
2. **Trusted Lab Key Check:** Verify `(publicSignals[0], publicSignals[1])` (`labAx, labAy`) exists in the Trusted ABDM Lab Registry and is active.
3. **Public Policy Match:** Verify `expectedRecordType`, `maxThreshold` / `maxBirthYear`, and `minIssuedAt` match what the Clinic is actually asking for (prevents a patient from proving `HbA1c <= 15.0%` and passing it off as `<= 6.5%`).
