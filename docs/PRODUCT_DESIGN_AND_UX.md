# Prana (प्राण) — Product Design & Rural-First UX Specification

## 1. Design Philosophy: "UPI Simplicity Meets Medical Privacy"

Most villagers in India already understand three digital patterns:
1. **4-digit PIN** (from UPI / PhonePe / Paytm)
2. **Green Tick vs. Red Cross** (instant pass/fail trust)
3. **Scanning a QR Code** (paying at a kirana shop)

**Prana** models its entire Patient PWA around those exact three mental models. Zero cryptographic jargon (`"Groth16"`, `"Poseidon"`, `"FHIR"`, `"Zero-Knowledge"`) is ever shown on the patient screen. On the patient side, it is simply **"आपका सेहत ताला (Your Health Lock)"** and **"सुरक्षित पर्ची (Safe Proof Card)"**.

---

## 2. Brand Identity & Visual System

### Name & Tagline
- **Primary Name:** **Prana** (**प्राण**) — short, 2 syllables, culturally resonant ("life force"), easy to pronounce in Hindi, Marathi, Gujarati, Tamil, Bengali, and English.
- **Patient Tagline:** *"सबूत दिखाएँ, पूरी बीमारी नहीं"* / *"Share the Proof, Not Your Past"*
- **Clinic Portal Subtitle:** *ABDM Zero-Knowledge Verifier (HIU)*

### Color Palette (High-Contrast, Sunlight-Readable)
Designed for low-brightness budget Android screens in outdoor village sunlight (WCAG AAA contrast ratios):

| Role | Hex | Usage |
| :--- | :--- | :--- |
| **Deep Leaf Green** | `#14532D` | Primary actions, "Verified Safe" header, trust badges |
| **Fresh Mint Surface** | `#ECFDF5` | Verified proof card background, positive clearance tint |
| **Warm Ivory Canvas** | `#FAF8F5` | Main app background (reduces glare vs harsh `#FFFFFF`) |
| **Saffron Accent** | `#D97706` | Voice speaker button, primary CTA highlights, attention cues |
| **Trust Slate Ink** | `#1E293B` | Primary body text (high readability) |
| **Muted Stone** | `#64748B` | Secondary labels only (never below `14px`) |
| **Alert Crimson** | `#B91C1C` | Invalid/tampered proof, expired QR, out-of-range alert |
| **Privacy Indigo** | `#312E81` | Clinic portal & cryptographic verification badge (expert view) |

### Typography & Touch Targets
- **Fonts:** `Noto Sans` + `Noto Sans Devanagari` (Google Fonts / self-hosted for offline PWA).
- **Minimum Body Text:** `18px` (`1.125rem`) on Patient screens; `22px`–`26px` for card titles.
- **Minimum Tap Target:** `56px × 56px` for all primary buttons (meets rural/older-adult motor accessibility).
- **Card-First Layout:** Maximum 2–3 big cards per screen; no nested hamburger menus or multi-column tables on mobile.

---

## 3. Three-Portal User Experience (Same Next.js App, Clear Role Switcher)

For seamless hackathon judging and real-world clarity, the app exposes 3 cleanly separated routes (plus a bottom/top demo switcher bar in hackathon mode):

1. **`/` & `/patient/*` — Patient Locker PWA (Village Citizen)**
2. **`/clinic` — Clinic / Employer Verifier Portal (HIU)**
3. **`/lab` — ABDM Lab Issuer Simulator (HIP)**

---

## 4. Patient PWA Screen-by-Screen Blueprint

### Screen P1: Language & PIN Unlock (`/patient`)
- **Top Bar:** Language toggle pill (`हिंदी | English`) with a clear globe/speaker icon.
- **Voice Welcome Button:** Big saffron speaker button (*"सुनें / Listen"*): reads *"अपने रिपोर्ट खोलने के लिए 4 अंकों का पिन डालें"* / *"Enter your 4-digit PIN to open your health lock."*
- **PIN Pad:** Giant `64px` circular numeric buttons (`0–9`) + optional **"अंगूठा / Fingerprint"** button (WebAuthn) if already enrolled.
- **First-Time Demo Shortcut:** One-tap **"नया खाता बनाएँ / Quick Demo Setup"** button that generates a local AES-GCM vault, sets a demo ABHA address (e.g., `ramesh.rampur@abdm`), and optionally loads 3 starter lab records.

### Screen P2: My Health Cards (`/patient/vault`)
- **Header:** `"नमस्ते, रमेश जी"` + ABHA ID chip + Lock button + Audio Guide icon.
- **Action Row:** Two large side-by-side buttons:
  - 📥 **"नई रिपोर्ट लाएँ / Fetch from Lab"** (Connects to simulated ABDM HIP Lab)
  - 📲 **"सुरक्षित सबूत बनाएँ / Create Safe Proof"** (Primary green CTA)
- **Record List (Icon-First Cards):**
  Each FHIR `DiagnosticReportLab` record is rendered as a friendly visual card with **no raw medical jargon**:
  1. 🩸 **Sugar Check (HbA1c)** — *"City Pathology Lab • 12 Dec"* — Badge: `Controlled (5.9%)` [Private: Visible only to you]
  2. 🫁 **TB / Infection Test** — *"District Hospital • 04 Nov"* — Badge: `Negative / Safe` [Private: Visible only to you]
  3. 💉 **Age & Vaccine Card** — *"PHC Rampur • 18 Oct"* — Badge: `Age 34 • Vaccinated` [Private: Visible only to you]
- **Privacy Reminder Banner:** Padlock icon + *"ये रिपोर्ट केवल आपके फ़ोन में बंद हैं। कोई डॉक्टर इसे बिना आपकी अनुमति के नहीं देख सकता।"*

### Screen P3: Choose What to Prove (`/patient/prove`)
Instead of asking the user to pick fields or thresholds manually:
- **Simple Question:** *"आप क्लिनिक को क्या साबित करना चाहते हैं?"* (*"What do you want to prove to the clinic?"*)
- **3 Big Visual Proof Tiles (1-Tap Selection):**
  1. 🟢 **"मैं संक्रमण-मुक्त हूँ"** (*"I am Infection-Free / Fit for Work"*) — Proves `TB/HIV/Infectious = Negative` without showing any other test.
  2. 🩺 **"मेरा शुगर नियंत्रण में है"** (*"My Sugar is Controlled (<= 6.5%)"*) — Proves HbA1c is within safe range without showing the exact number or other reports.
  3. 🪪 **"मेरी उम्र 18+ और टीका पूर्ण है"** (*"I am 18+ & Fully Vaccinated"*) — Proves eligibility without exposing date of birth or ID number.
- **Live Proof Generation State (1–2 seconds):**
  - Animated green shield: *"सुरक्षित मुहर बन रही है... (Creating privacy seal...)"*
  - Runs `snarkjs.groth16.fullProve` in Web Worker.

### Screen P4: Safe Proof QR Card (`/patient/share/[proofId]`)
- **Visual Design:** Looks like an official green-bordered **"Prana Pass"** card.
- **Top Label:** Large green check + plain text claim: e.g., **"SHOWN: Sugar Controlled (<= 6.5%)"**
- **Center:** Crisp, high-contrast **QR Code** (contains compressed Groth16 proof + public signals + Lab signature timestamp).
- **Red Privacy Shield Strip (Crucial for judges & patients!):**
  - 🔒 **"HIDDEN: Exact Sugar %, TB History, Full Name/DOB, Other Lab Reports"**
- **Bottom Buttons:**
  - 🔊 **"बोलकर सुनें / Read Aloud"** (Speaks in Hindi/English what is shared vs hidden)
  - 📋 **"कोड कॉपी करें / Copy Proof Code"** (Fallback if camera unavailable)
  - ⬇️ **"फ़ोटो सेव करें / Save Card"** (Exports PNG for WhatsApp/print)

---

## 5. Clinic / Doctor Verifier Portal (`/clinic`)

Designed for both rural PHCs (tablet/phone) and city clinics (desktop), with a **"Privacy Transparency Inspector"** panel that wows hackathon judges:

1. **Two Input Modes:**
   - **Scan Patient QR** (Live camera via `html5-qrcode`)
   - **Paste / Load Proof JSON** (Quick 1-click demo load for judges testing on one laptop)
2. **Instant Verification Result Banner:**
   - ✅ **CRYPTOGRAPHICALLY VERIFIED (Groth16 Valid)** — Signed by Trusted ABDM Lab (`District Hospital HIP`) | Claim: `HbA1c <= 6.5%` | Valid & Untampered.
   - ❌ **INVALID / TAMPERED PROOF** — Immediate red alert if a single bit is altered or wrong lab key is used.
3. **"What the Clinic Actually Received" Panel:**
   - Shows the raw JSON received by the clinic (`proof.pi_a`, `pi_b`, `pi_c`, `publicSignals`) alongside a clear callout: **"Zero personal medical values, zero unrelated conditions, zero database lookups."**

---

## 6. ABDM Lab Issuer Simulator (`/lab`)

Allows judges or developers to act as an ABDM **Health Information Provider (HIP)**:
- Select a patient ABHA address (`ramesh.rampur@abdm`).
- Pick a preset clinical template or customize values:
  - HbA1c `%` (e.g., `5.9%` vs `8.4%` — lets you test both passing and failing ZK proofs!)
  - TB / Infectious Status (`Negative` / `Positive`)
  - Birth Year & Immunization Status
- Click **"Sign & Issue ABDM FHIR Bundle"**:
  - Generates an **NRCeS FHIR R4 `DiagnosticReportLab`** JSON bundle.
  - Computes the Poseidon field hash and signs it with the Lab's **BabyJubJub EdDSA** private key.
  - Pushes it to the patient's Inbox / Sync queue (or lets patient import via 1 click / QR).

---

## 7. Rural Accessibility & Voice Matrix

| Feature | Implementation | Rural Benefit |
| :--- | :--- | :--- |
| **Bilingual UI** | `hi` (Devanagari Hindi) + `en` (English) JSON dictionary, extensible to `mr`, `ta`, `bn` | Accessible across Hindi-belt & easily localized |
| **Audio Guidance** | Web Speech API (`speechSynthesis` with `hi-IN` / `en-IN` voices) + Bhashini ULCA TTS adapter interface | Non-readers can tap the orange speaker icon on any screen to hear instructions |
| **Iconography** | Large Lucide + custom medical pictograms (drop of blood, lungs, shield, lock, QR) | Meaning is clear even without reading labels |
| **Offline-First** | Serwist Service Worker caches app shell, WASM circuits, `.zkey`, and verification keys | Works in 2G/no-signal village clinics |
| **Zero Crypto Jargon** | Patient sees *"सेहत मुहर (Health Seal)"*, *"गुप्त ताला (Secret Lock)"* | Removes fear and technical friction |
