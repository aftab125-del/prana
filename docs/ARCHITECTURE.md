# Prana (प्राण) — System Architecture & ABDM Interoperability

## 1. High-Level Architecture

Prana separates **data custody**, **proof generation**, and **verification** so that no central server or clinic ever sees raw patient medical records unless explicitly consented.

```mermaid
flowchart LR
    subgraph HIP["1. ABDM Lab Simulator (HIP)"]
        FHIR["FHIR R4 DiagnosticReportLab Builder"]
        EDDSA["BabyJubJub EdDSA Signer"]
        FHIR --> EDDSA
    end

    subgraph GW["2. Simulated ABDM Gateway & Registry"]
        KEYREG["Trusted Lab Public Key Registry"]
        INBOX["Encrypted Record Relay Queue"]
    end

    subgraph PWA["3. Patient Health Locker PWA (Local-First)"]
        VAULT["IndexedDB + AES-256-GCM (Dexie)"]
        PIN["4-Digit PIN / WebAuthn Unlock"]
        WORKER["Web Worker: snarkjs + Circom WASM"]
        QRGEN["fflate + QR Proof Card Generator"]
        PIN --> VAULT
        VAULT --> WORKER
        WORKER --> QRGEN
    end

    subgraph HIU["4. Clinic / Employer Verifier (HIU)"]
        SCAN["html5-qrcode Scanner"]
        VERIFY["snarkjs Groth16 Verifier (Offline/Online)"]
        AUDIT["Zero-Leakage Verification Stamp"]
        SCAN --> VERIFY --> AUDIT
    end

    EDDSA -->|"Signed FHIR + Poseidon Claim"| INBOX
    EDDSA -.->|"Publishes Lab Ax, Ay"| KEYREG
    INBOX -->|"Patient Pulls Record"| VAULT
    QRGEN -->|"QR Code / Proof JSON (Zero Raw Data)"| SCAN
    KEYREG -.->|"Checks Trusted Lab Key"| VERIFY
```

---

## 2. End-to-End Sequence Flow

```mermaid
sequenceDiagram
    actor Patient as Citizen (Ramesh)
    participant Lab as ABDM Lab (HIP)
    participant Vault as Prana PWA (IndexedDB)
    participant Worker as ZK Prover Web Worker
    participant Clinic as Village Clinic (HIU)

    Lab->>Lab: Create NRCeS FHIR R4 DiagnosticReportLab
    Lab->>Lab: Compute Poseidon(claimFields) & Sign via BabyJubJub EdDSA
    Lab-->>Vault: Deliver Signed FHIR Bundle + Signature (HIP -> Locker)
    Vault->>Vault: Encrypt with AES-256-GCM (PIN-derived key) & save in IndexedDB

    Patient->>Vault: Unlock with 4-digit PIN or Fingerprint
    Patient->>Vault: Tap "Prove Sugar Controlled (<= 6.5%)"
    Vault->>Worker: Pass private witness (HbA1c=59, Lab Sig, Salt)
    Worker->>Worker: Run Circom WASM + snarkjs.groth16.fullProve (<2s)
    Worker-->>Vault: Return Groth16 Proof + Public Signals
    Vault->>Patient: Render Compressed QR Code Proof Card

    Patient->>Clinic: Show QR Code (Works Offline!)
    Clinic->>Clinic: Scan QR -> Decompress Proof + Public Signals
    Clinic->>Clinic: Verify Lab Public Key (Ax, Ay) + snarkjs.groth16.verify
    Clinic-->>Patient: Green Stamp: "Sugar Controlled Verified" (Zero raw data leaked)
```

---

## 3. ABDM & NRCeS FHIR R4 Interoperability Design

Even though a 24–48h hackathon uses a simulated ABDM gateway (avoiding NHA sandbox credential approval delays), **every payload strictly follows NRCeS ABDM FHIR R4 schemas** so swapping in live ABDM APIs later only changes the transport adapter.

### Supported FHIR R4 Bundle Structure (`DiagnosticReportRecord`)
Each record imported from the Lab HIP simulator is a valid `Bundle` (`type: "document"`) containing:
1. **`Composition`** (`DiagnosticReportRecord` profile) — metadata, author Organization (HIP), subject Patient (ABHA address).
2. **`Patient`** — minimal demographic record (`abhaAddress`, `birthYear`).
3. **`DiagnosticReport`** (`DiagnosticReportLab` profile) — `status: "final"`, `category: LAB`, `issued`, references to `Observation` entries.
4. **`Observation`** — LOINC-coded clinical metrics:
   - `4548-4` — Hemoglobin A1c/Hemoglobin.total in Blood (`%`, stored scaled `×10`, e.g., `5.9%` -> `59`)
   - `4537-7` / `LP14298-1` — Infectious / Tuberculosis screening (`0 = Negative`, `1 = Positive`)
   - `82774-1` — Immunization Status (`1 = Complete`, `0 = Incomplete`)
5. **Prana ZK Attestation Extension (`pranaSignature`)**:
   - Attached alongside the FHIR bundle: `{ issuerId, labPubKey: [Ax, Ay], claimSchemaId, fields, poseidonHash, signature: { R8, S }, issuedAt }`.

### ABDM Consent Mapping
In standard ABDM, a consent artifact grants an HIU access to raw FHIR bundles. Prana introduces a **`zk-selective-proof` consent mode**:
- Standard ABDM Consent: `HIP -> HIU (Full FHIR Bundle)`
- Prana ZK Consent: `HIP -> Patient Locker (Full Signed FHIR) -> HIU (Groth16 Proof + Public Assertion Only)`

---

## 4. Local-First Encrypted Locker & Recovery Architecture

| Layer | Technology | Details |
| :--- | :--- | :--- |
| **Database** | Dexie.js (IndexedDB) | Stores `vaultMeta`, `healthRecords`, `generatedProofs`, `trustedLabs` |
| **Key Derivation** | Web Crypto `PBKDF2` | 100,000 iterations, SHA-256, 16-byte random salt per user -> derives 256-bit `AES-GCM` wrapping key from 4–6 digit PIN |
| **Encryption** | Web Crypto `AES-256-GCM` | Random 12-byte IV per record; ciphertext + authTag stored in IndexedDB |
| **Biometric Quick Unlock** | WebAuthn (`@simplewebauthn/browser`) | Optional local credential unlock on supported Android devices |
| **Phone-Loss Backup** | Encrypted `.prana` File + Optional Sync API | Exports AES-GCM encrypted JSON backup (or syncs encrypted blob to `/api/backup` keyed by recovery phrase) — server never sees plaintext |

### Dexie Schema (`lib/vault/db.ts`)
- `settings`: `id, abhaAddress, displayName, language, pinSalt, pinVerifierHash, encryptedMasterKey`
- `records`: `id, abhaAddress, reportType, issuerId, issuedAt, encryptedPayload, iv`
- `proofs`: `id, recordId, circuitId, claimSummary, publicSignals, proofJson, createdAt`
- `labs`: `issuerId, name, nameHi, ax, ay, verified`

---

## 5. Offline-First PWA & Self-Contained QR Compression

A standard `snarkjs` Groth16 JSON proof + public signals is ~1.2–1.5 KB uncompressed. Scanning a dense 1.5 KB JSON QR code on a low-end village phone camera can be slow.

**Prana's QR Optimization Pipeline:**
1. Strip whitespace and pack proof coordinates + public signals + `circuitId` + `nonce` into a compact array/tuple format (`~700 bytes`).
2. Compress with **`fflate.zlibSync`** (level 9) + Base64url encode (`~420–520 chars`).
3. Prefix with `PRANA1:` -> fits cleanly in a **QR Version 15–18 (Error Correction Level M)** code, which scans instantaneously even on a 5MP budget Android camera or printed paper!
4. **Offline Clinic Verification:** Because the Serwist Service Worker precaches `/clinic`, `snarkjs`, and all `verification_key.json` + trusted `labs` public keys, the Clinic Portal verifies the QR code with **zero internet connection**.

---

## 6. Security & Threat Model Boundaries

| Threat | Mitigation |
| :--- | :--- |
| **Fake Lab issuing forged reports** | Clinic checks `(Ax, Ay)` public signals against the Trusted ABDM Lab Registry before trusting the proof |
| **Patient altering lab value (e.g., 8.4% -> 5.9%)** | Impossible without Lab's BabyJubJub private key; `EdDSAPoseidonVerifier` inside the ZK circuit fails witness generation |
| **Replay of someone else's QR proof** | Circuit binds `patientNullifier = Poseidon(patientSecret, recordId)` & `verifierNonce` / `issuedAt` into public signals |
| **Stolen unlocked phone** | Auto-lock timer (2 mins) clears decrypted master key from React memory; IndexedDB holds only AES-256-GCM ciphertext |
| **Tampered QR code in transit** | `snarkjs.groth16.verify` mathematically rejects any 1-bit modification to `proof` or `publicSignals` |
