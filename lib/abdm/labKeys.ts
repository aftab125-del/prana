import { derivePublicKeyFromHex } from "@/lib/zk/eddsaClaim";
import type { TrustedLabEntry } from "@/lib/zk/types";

export interface DemoLabConfig {
  issuerId: string;
  name: string;
  nameHi: string;
  location: string;
  privateKeyHex: string;
}

// Deterministic hackathon demo HIP keypair (never use static keys in production!)
export const DEMO_LABS: DemoLabConfig[] = [
  {
    issuerId: "hip-rampur-phc-01",
    name: "Rampur District Hospital Lab (ABDM HIP)",
    nameHi: "रामपुर जिला अस्पताल लैब",
    location: "Rampur PHC, Uttar Pradesh",
    privateKeyHex:
      "0a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f9",
  },
  {
    issuerId: "hip-city-path-02",
    name: "Jan Aushadhi Diagnostics (ABDM HIP)",
    nameHi: "जन औषधि जांच केंद्र",
    location: "Lucknow, Uttar Pradesh",
    privateKeyHex:
      "11223344556677889900aabbccddeeff11223344556677889900aabbccddeeff",
  },
];

let cachedRegistry: TrustedLabEntry[] | null = null;

export async function getTrustedLabRegistry(): Promise<TrustedLabEntry[]> {
  if (cachedRegistry) return cachedRegistry;
  const entries: TrustedLabEntry[] = [];
  for (const lab of DEMO_LABS) {
    const { ax, ay } = await derivePublicKeyFromHex(lab.privateKeyHex);
    entries.push({
      issuerId: lab.issuerId,
      name: lab.name,
      nameHi: lab.nameHi,
      location: lab.location,
      ax,
      ay,
      active: true,
    });
  }
  cachedRegistry = entries;
  return entries;
}
