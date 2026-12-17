function bytesToB64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function randomHex(byteLength = 16): string {
  const buf = crypto.getRandomValues(new Uint8Array(byteLength));
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function deriveWrappingKeyFromPin(
  pin: string,
  saltBytes: Uint8Array<ArrayBuffer>
): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: 100_000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function hashPinVerifier(
  pin: string,
  saltBytes: Uint8Array<ArrayBuffer>
): Promise<string> {
  const combined = new Uint8Array(saltBytes.length + pin.length);
  combined.set(saltBytes, 0);
  combined.set(new TextEncoder().encode(pin), saltBytes.length);
  const digest = await crypto.subtle.digest("SHA-256", combined);
  return bytesToB64(new Uint8Array(digest));
}

export async function encryptWithPinKey(
  key: CryptoKey,
  plaintextJson: string
): Promise<{ ciphertextB64: string; ivB64: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
  const encoded = new TextEncoder().encode(plaintextJson);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );
  return {
    ciphertextB64: bytesToB64(new Uint8Array(cipherBuffer)),
    ivB64: bytesToB64(iv),
  };
}

export async function decryptWithPinKey(
  key: CryptoKey,
  ciphertextB64: string,
  ivB64: string
): Promise<string> {
  const iv = b64ToBytes(ivB64);
  const ciphertext = b64ToBytes(ciphertextB64);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );
  return new TextDecoder().decode(plainBuffer);
}

export function generateSaltB64(): string {
  return bytesToB64(crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16))));
}

export function decodeSaltB64(saltB64: string): Uint8Array<ArrayBuffer> {
  return b64ToBytes(saltB64);
}
