# Prana (प्राण) — Complete Tooling Research & Windows Setup Guide

## 1. Environment Audit (Current Machine: Windows)

Verified on `f:\prana`:
- **Node.js:** `v24.16.0` (Installed ✅)
- **npm:** `11.13.0` (Installed ✅)
- **Git:** `2.54.0.windows.1` (Installed ✅)
- **Rust / Cargo / Circom:** Not installed yet ❌ (see Section 3 below — no Rust installation required if using the prebuilt `circom-windows-amd64.exe` binary or `circom2` npm package).

---

## 2. Complete Tooling & Dependency Matrix

| Category | Tool / Package | Why We Chose It | Alternative |
| :--- | :--- | :--- | :--- |
| **App Framework** | `next` (App Router, TypeScript) | Full-stack React + API routes + PWA + Web Worker support in one monorepo | Vite + Express |
| **Styling & UI** | `tailwindcss` + `lucide-react` | High-contrast accessible utility styling + crisp vector medical/safety icons | Chakra UI |
| **PWA & Offline** | `@serwist/next` + `serwist` | Modern Workbox successor for Next.js App Router; precaches `.wasm`, `.zkey`, `/clinic` | `next-pwa` (unmaintained) |
| **Local Encrypted DB** | `dexie` + `dexie-react-hooks` | Clean TypeScript IndexedDB wrapper with reactive hooks for offline patient vault | Raw `idb` |
| **Vault Crypto** | Native `window.crypto.subtle` + `@simplewebauthn/browser` | Zero-dependency `PBKDF2` + `AES-256-GCM` encryption + optional Android fingerprint unlock | `crypto-js` (legacy) |
| **ZK Compiler** | `circom` (`circom-windows-amd64.exe` or `circom2` npm) | Compiles `.circom` circuits into `.r1cs` and browser `.wasm` witness generator | Noir / Halo2 |
| **ZK Circuits Lib** | `circomlib` | Audited templates: `Poseidon`, `EdDSAPoseidonVerifier`, `LessEqThan`, `GreaterEqThan` | Custom gates |
| **ZK JS & Prover** | `snarkjs` + `circomlibjs` | Pure JS/WASM BabyJubJub EdDSA signing + Groth16 proving & verification in browser | Rust WASM prover |
| **Powers of Tau** | `powersOfTau28_hez_final_14.ptau` | Polygon Hermez ceremony file supporting up to $2^{14}$ (`16,384`) constraints | Custom local ptau |
| **QR Generation** | `qrcode.react` | Crisp SVG/Canvas QR codes + easy PNG download for WhatsApp/printing | `qrcode` |
| **QR Compression** | `fflate` | Ultra-fast 8 KB deflate compression library so Groth16 proof fits cleanly in one QR code | `pako` (larger) |
| **QR Scanning** | `html5-qrcode` | Reliable mobile/laptop camera QR scanner inside React client component | `jsQR` (manual canvas) |
| **Voice & i18n** | Web Speech API (`speechSynthesis`) + JSON dicts (`hi`/`en`) | Zero-cost offline/built-in Hindi (`hi-IN`) & English (`en-IN`) voice guidance; Bhashini-ready adapter | External paid TTS |
| **ABDM Standards** | NRCeS FHIR R4 `DiagnosticReportLab` TS builder | Authentic ABDM-compliant JSON bundles without needing NHA sandbox credentials upfront | Live ABDM Sandbox API |
| **Testing** | `vitest` + `playwright` (or `tsx` circuit test runner) | Fast automated proof-pass / proof-fail / tamper-rejection verification | Jest |

---

## 3. Step-by-Step Windows Installation Guide

### Step A: Install Circom 2 on Windows (Pick Option 1 — Fastest)

**Option 1: Prebuilt Official Binary (Recommended, 30 seconds)**
1. Download `circom-windows-amd64.exe` from the [iden3/circom GitHub Releases](https://github.com/iden3/circom/releases).
2. Rename it to `circom.exe` and place it in `C:\tools\circom\circom.exe` (or inside `f:\prana\bin\circom.exe`).
3. Add that folder to your Windows `PATH` (or invoke `.\bin\circom.exe` in PowerShell).
4. Verify:
   ```powershell
   circom --version
   ```

**Option 2: NPM Wrapper (`circom2`)**
```powershell
npm install -g circom2
circom2 --version
```

*(Option 3 — only if you want to build from source: install Rust via `winget install Rustlang.Rustup`, then `cargo build --release` from `iden3/circom`.)*

---

### Step B: Initialize Next.js & Install Project Dependencies

```powershell
# Inside f:\prana (once ready to scaffold)
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*"

# Runtime dependencies
npm install snarkjs circomlibjs dexie dexie-react-hooks qrcode.react html5-qrcode fflate lucide-react @serwist/next serwist @simplewebauthn/browser

# Dev & Circuit dependencies
npm install -D circomlib tsx vitest @types/offscreencanvas
```

---

### Step C: Download Powers of Tau File (`pot14`)

Our circuits use ~5,000–6,500 constraints, so `powersOfTau28_hez_final_14.ptau` ($2^{14} = 16,384$ max constraints) is ideal:

```powershell
New-Item -ItemType Directory -Force -Path circuits\ptau
Invoke-WebRequest -Uri "https://hermez.s3-eu-west-1.amazonaws.com/powersOfTau28_hez_final_14.ptau" -OutFile "circuits\ptau\powersOfTau28_hez_final_14.ptau"
```

---

### Step D: Crucial Next.js + WASM + PWA Gotchas on Windows

1. **WebAssembly & Node Polyfills in `next.config.ts`:**
   `circomlibjs` and `snarkjs` may reference `fs`, `readline`, or `os` in server/client bundling. Configure `webpack.resolve.fallback` in `next.config.ts`:
   ```ts
   webpack: (config, { isServer }) => {
     if (!isServer) {
       config.resolve.fallback = {
         ...config.resolve.fallback,
         fs: false,
         readline: false,
         os: false,
         path: false,
       };
     }
     return config;
   }
   ```
2. **Serwist Build Flag:**
   Serwist compiles the Service Worker during `npm run build` (using Webpack). Test offline mode with:
   ```powershell
   npm run build
   npm run start
   ```
3. **Mobile Camera Testing (`html5-qrcode`) Requires HTTPS:**
   Browsers block `navigator.mediaDevices.getUserMedia()` on non-HTTPS LAN IPs (like `http://192.168.1.5:3000`).
   - On the same laptop (`http://localhost:3000`), camera works directly.
   - To demo live on an Android phone scanning the QR code, expose port `3000` over HTTPS using **Cloudflare Tunnel** or **ngrok**:
     ```powershell
     npx cloudflared tunnel --url http://localhost:3000
     ```
4. **Web Worker for `snarkjs`:**
   Always run `snarkjs.groth16.fullProve` inside a dedicated Web Worker (`workers/zkProver.worker.ts`) so the UI never freezes during proof generation.
