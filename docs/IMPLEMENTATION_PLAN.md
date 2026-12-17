# Prana (प्राण) — Hackathon Implementation Plan & File Blueprint

## 1. Target Monorepo Directory Structure

```text
f:\prana\
├── README.md
├── docs/
│   ├── PRODUCT_DESIGN_AND_UX.md
│   ├── ARCHITECTURE.md
│   ├── ZK_CRYPTO_SPEC.md
│   ├── TOOLS_AND_SETUP.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── HACKATHON_PITCH_AND_DEMO.md
├── circuits/
│   ├── disease_clearance.circom       # Stigma-free negative status circuit
│   ├── sugar_range.circom             # HbA1c <= threshold circuit
│   ├── eligibility_check.circom       # Age 18+ & immunized circuit
│   ├── ptau/                          # powersOfTau28_hez_final_14.ptau (gitignored)
│   ├── build/                         # Compiled r1cs, wasm, intermediate zkeys
│   └── scripts/
│       ├── compile-circuits.ps1       # Compiles all 3 circuits & exports to public/zk/
│       └── test-circuits.ts           # Automated pass/fail/tamper tests via tsx
├── public/
│   ├── manifest.json                  # PWA install metadata (or app/manifest.ts)
│   ├── icons/                         # 192x192 & 512x512 Prana lotus/shield icons
│   └── zk/
│       ├── disease_clearance.wasm
│       ├── disease_clearance_final.zkey
│       ├── disease_clearance_vkey.json
│       ├── sugar_range.wasm
│       ├── sugar_range_final.zkey
│       ├── sugar_range_vkey.json
│       ├── eligibility_check.wasm
│       ├── eligibility_check_final.zkey
│       └── eligibility_check_vkey.json
├── app/
│   ├── layout.tsx                     # Noto Sans + Devanagari fonts, Voice/Lang providers
│   ├── page.tsx                       # Simple landing / role selector + Patient quick entry
│   ├── sw.ts                          # Serwist offline Service Worker
│   ├── manifest.ts                    # Next.js PWA manifest
│   ├── patient/
│   │   ├── page.tsx                   # PIN / Fingerprint Unlock + Quick Demo Setup
│   │   ├── vault/page.tsx             # Icon-first Health Cards + Fetch from Lab
│   │   ├── prove/page.tsx             # 3 Visual Proof Tiles + ZK Worker Progress
│   │   └── share/[id]/page.tsx        # Self-contained QR Pass + Shown vs Hidden Strip
│   ├── clinic/
│   │   └── page.tsx                   # QR Scanner + Offline Groth16 Verifier + Privacy Audit
│   ├── lab/
│   │   └── page.tsx                   # ABDM HIP Simulator (Issue Signed FHIR Bundles)
│   └── api/
│       ├── lab/issue/route.ts         # Signs FHIR DiagnosticReportLab with Lab EdDSA key
│       ├── lab/registry/route.ts      # Returns Trusted ABDM Lab Public Keys (Ax, Ay)
│       └── inbox/route.ts             # Simulated ABDM HIP -> Locker delivery queue
├── components/
│   ├── RoleNav.tsx                    # Clean hackathon switcher (Patient | Clinic | Lab)
│   ├── VoiceSpeakerButton.tsx         # Big saffron TTS speaker button (Hindi/English)
│   ├── LanguageToggle.tsx             # हिंदी | English pill switcher
│   ├── PinPad.tsx                     # Large 64px village-friendly PIN entry + WebAuthn
│   ├── HealthRecordCard.tsx           # Plain-language icon card for FHIR records
│   ├── ProofQRCard.tsx                # Green Prana Pass QR + Shown/Hidden privacy strip
│   └── QrScanner.tsx                  # Client-safe html5-qrcode camera scanner
├── lib/
│   ├── abdm/
│   │   ├── fhirTypes.ts               # NRCeS DiagnosticReportLab & Observation TS types
│   │   ├── buildFhirBundle.ts         # Generates valid FHIR R4 bundles
│   │   └── labKeys.ts                 # Demo ABDM Lab (HIP) BabyJubJub keypair & registry
│   ├── vault/
│   │   ├── db.ts                      # Dexie IndexedDB schema
│   │   └── crypto.ts                  # PBKDF2 + AES-256-GCM encrypt/decrypt + WebAuthn helper
│   ├── zk/
│   │   ├── eddsaClaim.ts              # Poseidon claim hashing & BabyJubJub EdDSA signing
│   │   ├── qrCodec.ts                 # fflate deflate + Base64url PRANA1: QR pack/unpack
│   │   ├── verifyProof.ts             # Full 3-layer Clinic verification (Groth16 + Key + Policy)
│   │   └── types.ts                   # Circuit IDs, public signal mappings
│   ├── i18n/
│   │   ├── en.json                    # Simple English copy
│   │   ├── hi.json                    # Simple conversational Hindi (Devanagari) copy
│   │   └── useTranslation.ts          # Context hook + Web Speech TTS helper
└── workers/
    └── zkProver.worker.ts             # Dedicated Web Worker for snarkjs.groth16.fullProve
```

---

## 2. Core TypeScript Interfaces

```ts
// lib/zk/types.ts
export type CircuitId = "disease_clearance" | "sugar_range" | "eligibility_check";

export interface PranaLabAttestation {
  issuerId: string;
  issuerName: string;
  issuerNameHi: string;
  labAx: string;
  labAy: string;
  claimSchema: CircuitId;
  recordType: 1 | 2 | 3;
  patientSecretHash: string;
  metricValue: number;      // e.g., 59 (HbA1c 5.9%), 0 (Negative), 1992 (Birth Year)
  secondaryFlag: number;    // e.g., 1 (Immunized)
  issuedAt: number;         // Unix seconds
  salt: string;             // Random BigInt string
  signature: {
    R8x: string;
    R8y: string;
    S: string;
  };
}

export interface CompactPranaProofPayload {
  v: 1;
  c: CircuitId;
  issuerId: string;
  p: unknown;               // Groth16 proof (pi_a, pi_b, pi_c)
  s: string[];              // publicSignals
  ts: number;               // Proof generation timestamp
}
```

---

## 3. 36-Hour Hackathon Execution Roadmap

### Phase 1 (Hours 0–4): Environment, Circuits & Trusted Setup
- [ ] Download `circom.exe` (`circom-windows-amd64.exe`) and `powersOfTau28_hez_final_14.ptau`.
- [ ] Scaffold Next.js App Router + Tailwind project in `f:\prana`.
- [ ] Write `disease_clearance.circom`, `sugar_range.circom`, `eligibility_check.circom`.
- [ ] Write `circuits/scripts/compile-circuits.ps1` to generate `.wasm`, `_final.zkey`, and `_vkey.json` into `public/zk/`.
- [ ] Write and run `circuits/scripts/test-circuits.ts` verifying:
  - Valid claim passes witness + Groth16 verify.
  - Out-of-range claim (e.g., `HbA1c = 8.4%`) fails witness generation.
  - Tampered `publicSignals` fails `groth16.verify`.

### Phase 2 (Hours 4–10): ABDM FHIR Simulator & Local Encrypted Vault
- [ ] Build `lib/abdm/buildFhirBundle.ts` (NRCeS `DiagnosticReportLab` + `Observation` JSON).
- [ ] Build `lib/zk/eddsaClaim.ts` using `circomlibjs` (`buildPoseidon`, `buildEddsa`).
- [ ] Implement `/api/lab/issue`, `/api/lab/registry`, and `/api/inbox`.
- [ ] Build `lib/vault/db.ts` (Dexie) and `lib/vault/crypto.ts` (PBKDF2 + AES-256-GCM + auto-lock).

### Phase 3 (Hours 10–18): Patient PWA & Village-First UX
- [ ] Implement `en.json` and `hi.json` dictionaries + `VoiceSpeakerButton` (`speechSynthesis` `hi-IN` / `en-IN`).
- [ ] Build `/patient` (64px PIN pad + 1-tap Demo Account setup + WebAuthn fingerprint option).
- [ ] Build `/patient/vault` (Icon-first cards, "Fetch from Lab" button, privacy banner).
- [ ] Build `workers/zkProver.worker.ts` + `/patient/prove` (3 big proof tiles + <2s proving animation).
- [ ] Build `lib/zk/qrCodec.ts` (`fflate` compression) + `/patient/share/[id]` (Green Prana Pass QR + Shown vs Hidden strip + Save PNG).

### Phase 4 (Hours 18–26): Clinic Verifier & Lab Simulator Portals
- [ ] Build `/clinic` with `html5-qrcode` camera scanner + paste-proof fallback.
- [ ] Implement `lib/zk/verifyProof.ts` (3-layer check: Groth16 math + Trusted Lab Registry + Public Policy threshold check).
- [ ] Add Clinic "Zero-Leakage Transparency Drawer" showing raw cryptographic proof vs hidden medical data.
- [ ] Build `/lab` HIP Simulator UI so judges can tweak HbA1c / TB status live and test passing vs failing proofs.

### Phase 5 (Hours 26–36): Offline PWA, End-to-End QA & Demo Polish
- [ ] Configure `@serwist/next` (`app/sw.ts`) to precache `/patient`, `/clinic`, and `/zk/*` artifacts.
- [ ] Test **Airplane Mode / Offline Demo**: generate QR on Patient PWA -> verify on Clinic Portal with Wi-Fi off!
- [ ] Test on real mobile browser via Cloudflare Tunnel (`https://...`) to confirm camera QR scan + touch target sizing.
- [ ] Record 90-second backup demo video & rehearse the 3-minute live pitch.
