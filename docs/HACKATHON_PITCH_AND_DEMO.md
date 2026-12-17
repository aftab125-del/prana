# Prana (प्राण) — Hackathon Pitch, Live Demo Script & Judge Q&A

## 1. The 30-Second Hook
> *"In rural India, a worker or expectant mother often skips a clinic check or job screening because handing over a medical file exposes their entire history—past TB, diabetes, or stigma-linked tests. ABDM connects hospitals digitally, but once a clinic downloads a FHIR report, the patient loses privacy. **Prana (प्राण)** fixes this: it is a village-simple, offline-ready ABDM Health Locker that turns signed lab reports into Zero-Knowledge QR Proofs—so you can prove **'I am fit and infection-free'** without revealing a single other detail of your medical past."*

---

## 2. 3-Minute Live Demo Script ("Ramesh from Rampur")

### Act 1: The Lab Issues an ABDM Record (`/lab` — 30 sec)
1. Open the **ABDM Lab Simulator (HIP)** tab.
2. Show Ramesh's profile (`ramesh.rampur@abdm`) with 3 clinical findings:
   - Blood Sugar (HbA1c): `5.9%` (Controlled)
   - TB / Infectious Screening: `Negative`
   - Birth Year: `1992`, Immunization: `Complete`
   - *(Optional confidential note in full FHIR bundle: "Past clinical note hidden from verifiers")*
3. Click **"Sign & Issue FHIR Bundle"**. Point out that the bundle follows **NRCeS FHIR R4 `DiagnosticReportLab`** and is signed with a **BabyJubJub EdDSA** key.

### Act 2: Ramesh's Village-Friendly Locker (`/patient` — 60 sec)
1. Switch to the **Patient PWA** on a mobile viewport.
2. Toggle **`हिंदी | English`** and tap the **Orange Speaker Button** — judges hear the app speak clear Hindi instructions (*"अपने रिपोर्ट खोलने के लिए पिन डालें"*).
3. Enter 4-digit PIN -> unlock local **AES-256-GCM IndexedDB Vault**.
4. Show the 3 large icon-first cards (*Sugar Check, TB Test, Vaccine Card*) -> click **"Create Safe Proof"** -> tap **"My Sugar is Controlled (<= 6.5%)"**.
5. In ~1.5 seconds (via Web Worker Groth16), the **Green Prana Pass QR Card** appears:
   - Highlight the **Green Strip**: `SHOWN: Sugar Controlled (<= 6.5%)`
   - Highlight the **Red Strip**: `HIDDEN: Exact 5.9% value, TB history, Birth Year, ABHA ID`

### Act 3: Offline Village Clinic Verification (`/clinic` — 45 sec)
1. Switch to the **Clinic Verifier (HIU)** (even with browser **Offline Mode** toggled on!).
2. Scan or load Ramesh's QR code -> instant **Green Cryptographic Stamp**: `VERIFIED BY GROTH16 | Signed by District Hospital Lab`.
3. Open the **"What the Clinic Received"** inspector -> show zero raw health numbers, zero medical history.
4. **Bonus Tamper / Fail Test (15 sec):** Change 1 character in the proof JSON (or issue an `8.4%` HbA1c report in Lab) -> show that forgery and out-of-range proofs are mathematically rejected.

---

## 3. Judge Q&A Cheat Sheet

**Q1: Does ABDM already support Zero-Knowledge Proofs?**  
*No. ABDM's Consent Manager controls which HIP shares FHIR bundles with which HIU, but once shared, the HIU sees the full DiagnosticReport. Prana sits cleanly on top of ABDM's FHIR R4 layer as a selective-disclosure Health Locker.*

**Q2: Real ABDM labs sign with RSA/ECDSA/PDFs—why did you use BabyJubJub EdDSA?**  
*Verifying RSA-2048 or SHA-256 inside a ZK circuit takes hundreds of thousands of constraints and stalls budget mobile phones. BabyJubJub EdDSA + Poseidon takes ~5,000 constraints (~1.5s in browser). In production, an ABDM-accredited HIP gateway or Health Locker bridge can issue dual-signed (ECDSA + BabyJubJub EdDSA) credentials.*

**Q3: What if a villager loses their phone or forgets their 4-digit PIN?**  
*Because records are encrypted locally with AES-256-GCM, losing the phone never leaks data. Users can export an encrypted backup file (or opt into encrypted cloud sync) AND re-fetch their signed FHIR records anytime from ABDM HIPs using their ABHA ID.*

**Q4: How do you stop someone from faking a lab or reusing someone else's QR code?**  
*Two checks: (1) The Clinic verifies the Lab's public key `(Ax, Ay)` in the public signals against the Trusted ABDM Lab Registry. (2) Each proof binds a `patientSecretHash` and `verifierNonce` into a Poseidon `nullifier`, preventing silent replay across sessions.*

**Q5: How does a non-literate villager actually use this?**  
*UPI proved villagers master 4-digit PINs, QR codes, and green ticks. Prana uses 56px+ icon-first buttons, zero technical words, Hindi/English toggle, and a 1-tap speaker button that reads every screen and proof aloud.*
