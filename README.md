# Prana (प्राण) — Patient-Controlled ABDM Health Locker with Zero-Knowledge Proofs

> **Problem Statement:** `EN2-58` — *Patient-Controlled Interoperable ABDM Health Locker with Zero-Knowledge Proofs*  
> **Domain:** Health Informatics & Cryptography  
> **Tagline:** *"Share the Proof, Not Your Past."* (*"सबूत दिखाएँ, पूरी बीमारी नहीं।")*

---

## What is Prana?

**Prana (प्राण)** is a privacy-first, offline-capable Progressive Web App (PWA) health locker aligned with India's **Ayushman Bharat Digital Mission (ABDM)** and **NRCeS FHIR R4** standards. It empowers any citizen—including first-time smartphone users in rural villages—to store signed medical records locally on their own phone and share **cryptographically verifiable Zero-Knowledge Proofs (ZKPs)** of specific health facts without exposing their full medical history.

### The Real-World Problem
In rural and semi-urban India, patients often avoid clinics, jobs, or community programs because sharing a paper file or full digital health record exposes sensitive conditions (such as past TB, HIV, mental health, or reproductive history). Even with ABDM's consent framework, once a clinic receives a full `DiagnosticReport` bundle, the patient loses granular control over what the verifier learns.

### How Prana Solves It
1. **ABDM-Aligned Interoperability (HIP -> Locker -> HIU):** Labs act as Health Information Providers (HIP) issuing NRCeS-compliant **FHIR R4 `DiagnosticReportLab`** bundles signed with **BabyJubJub EdDSA** keys.
2. **Local-First Encrypted Locker:** Records are stored strictly on the patient's device inside **IndexedDB**, encrypted with **AES-256-GCM** using a key derived from a simple **4-digit PIN** (or fingerprint via WebAuthn).
3. **Zero-Knowledge Selective Disclosure:** Using **Circom 2 + snarkjs (Groth16)** running inside a browser Web Worker, the patient proves claims in under 2 seconds without revealing raw values or unrelated history:
   - **Stigma-Free Clearance:** *"TB / Infectious Disease = Negative"* (no other lab history exposed)
   - **Range Proof:** *"HbA1c (Blood Sugar) <= 6.5% (Controlled)"* (exact reading & other conditions hidden)
   - **Eligibility Proof:** *"Age >= 18 & Fully Immunized"* (date of birth & Aadhaar/ABHA raw details hidden)
4. **Village-First UX:** Icon-first cards, color-coded trust stamps, **bilingual Hindi/English** UI with **one-tap voice readout**, and **self-contained offline QR proof cards** so even a primary health center with spotty internet can verify a proof.

---

## Documentation Index

| Document | Purpose |
| :--- | :--- |
| [Product Design & Rural UX](docs/PRODUCT_DESIGN_AND_UX.md) | Brand identity, color/typography system, screen wireframes, voice & bilingual accessibility specs |
| [System Architecture](docs/ARCHITECTURE.md) | End-to-end architecture, ABDM HIP/HIU FHIR R4 mapping, local-first vault encryption, QR payload compression |
| [ZK Cryptography Spec](docs/ZK_CRYPTO_SPEC.md) | BabyJubJub EdDSA + Poseidon trust model, Circom 2 circuit specs, trusted setup & security guards |
| [Tools & Setup Guide](docs/TOOLS_AND_SETUP.md) | Researched package matrix, Windows installation steps for Circom/snarkjs/Next.js, HTTPS mobile testing |
| [Implementation Plan](docs/IMPLEMENTATION_PLAN.md) | Target monorepo file tree, Dexie/FHIR schemas, and hour-by-hour 36-hour hackathon build roadmap |
| [Hackathon Pitch & Demo](docs/HACKATHON_PITCH_AND_DEMO.md) | 3-minute live demo script, persona walkthrough, judge Q&A cheat sheet |

---

## Planned Tech Stack (Hackathon MVP)

- **App Framework:** Next.js (App Router, TypeScript) + Tailwind CSS + Serwist (PWA Offline Support)
- **Local Encrypted Vault:** Dexie.js (IndexedDB) + Web Crypto API (`PBKDF2` + `AES-256-GCM`) + WebAuthn Biometrics
- **Zero-Knowledge Stack:** Circom 2 + `circomlib` + `circomlibjs` (Poseidon + BabyJubJub EdDSA) + `snarkjs` (Groth16 WASM in Web Worker)
- **QR & Offline Sharing:** `qrcode.react` + `fflate` (deflate compression) + `html5-qrcode`
- **Rural Accessibility:** Bilingual `en`/`hi` JSON dictionaries + Web Speech API (`hi-IN` / `en-IN`) + Lucide high-clarity icons
- **ABDM Standards:** NRCeS FHIR R4 `DiagnosticReportLab` & `Observation` JSON simulator + Consent Artifact model
