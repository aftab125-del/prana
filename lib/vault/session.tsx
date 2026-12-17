"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  db,
  type DecryptedHealthRecord,
  type EncryptedHealthRecordRow,
  type StoredProofRow,
  type VaultProfileRow,
} from "./db";
import {
  decodeSaltB64,
  decryptWithPinKey,
  deriveWrappingKeyFromPin,
  encryptWithPinKey,
  generateSaltB64,
  hashPinVerifier,
  randomHex,
} from "./crypto";
import { derivePatientSecretHash } from "@/lib/zk/eddsaClaim";
import type { IssuedInboxItem } from "@/lib/abdm/inboxStore";

export interface EncryptedPranaBackup {
  v: 1;
  exportedAt: number;
  profile: VaultProfileRow;
  records: EncryptedHealthRecordRow[];
  proofs: StoredProofRow[];
}

interface VaultSessionContextValue {
  hasProfile: boolean;
  isLoading: boolean;
  isUnlocked: boolean;
  profile: VaultProfileRow | null;
  patientSecretHex: string | null;
  patientSecretHash: string | null;
  records: DecryptedHealthRecord[];
  proofs: StoredProofRow[];
  createVault: (params: {
    displayName: string;
    abhaAddress: string;
    pin: string;
    seedStarter?: boolean;
  }) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<boolean>;
  unlockWithBiometric: () => Promise<boolean>;
  enrollBiometric: () => Promise<boolean>;
  lockVault: () => void;
  refreshRecords: () => Promise<void>;
  refreshProofs: () => Promise<void>;
  fetchFromLabInbox: () => Promise<number>;
  seedStarterReports: () => Promise<number>;
  exportEncryptedBackup: () => Promise<string>;
  importEncryptedBackup: (rawJson: string) => Promise<void>;
}

const AUTO_LOCK_MS = 5 * 60 * 1000;
const VaultSessionContext = createContext<VaultSessionContextValue | null>(null);

export function VaultSessionProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<VaultProfileRow | null>(null);
  const [wrappingKey, setWrappingKey] = useState<CryptoKey | null>(null);
  const [patientSecretHex, setPatientSecretHex] = useState<string | null>(null);
  const [patientSecretHash, setPatientSecretHash] = useState<string | null>(null);
  const [records, setRecords] = useState<DecryptedHealthRecord[]>([]);
  const [proofs, setProofs] = useState<StoredProofRow[]>([]);

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    try {
      const row = await db.profile.get("primary");
      setProfile(row ?? null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const refreshProofs = useCallback(async () => {
    const list = await db.proofs.orderBy("createdAt").reverse().toArray();
    setProofs(list);
  }, []);

  const decryptAllRecords = useCallback(async (key: CryptoKey) => {
    const encryptedRows = await db.records.orderBy("issuedAt").reverse().toArray();
    const decrypted: DecryptedHealthRecord[] = [];
    for (const row of encryptedRows) {
      try {
        const plain = await decryptWithPinKey(key, row.ciphertextB64, row.ivB64);
        decrypted.push(JSON.parse(plain) as DecryptedHealthRecord);
      } catch {
        // Ignore corrupt entry
      }
    }
    setRecords(decrypted);
  }, []);

  const saveInboxItemsToVault = useCallback(
    async (items: IssuedInboxItem[], key: CryptoKey) => {
      let savedCount = 0;
      for (const item of items) {
        const existing = await db.records.get(item.id);
        if (existing) continue;
        const record: DecryptedHealthRecord = {
          id: item.id,
          abhaAddress: item.abhaAddress,
          claimSchema: item.claimSchema,
          issuerId: item.attestation.issuerId,
          issuerName: item.attestation.issuerName,
          issuerNameHi: item.attestation.issuerNameHi,
          issuedAt: item.attestation.issuedAt,
          fhirBundle: item.fhirBundle,
          attestation: item.attestation,
        };
        const { ciphertextB64, ivB64 } = await encryptWithPinKey(
          key,
          JSON.stringify(record)
        );
        await db.records.put({
          id: record.id,
          abhaAddress: record.abhaAddress,
          claimSchema: record.claimSchema,
          issuerId: record.issuerId,
          issuedAt: record.issuedAt,
          ciphertextB64,
          ivB64,
        });
        savedCount++;
      }
      await decryptAllRecords(key);
      return savedCount;
    },
    [decryptAllRecords]
  );

  const seedReportsWithContext = useCallback(
    async (
      abhaAddress: string,
      displayName: string,
      secretHash: string,
      key: CryptoKey
    ): Promise<number> => {
      const starterSpecs = [
        {
          issuerId: "hip-rampur-phc-01",
          claimSchema: "sugar_range",
          metricValue: 59,
          secondaryFlag: 0,
        },
        {
          issuerId: "hip-rampur-phc-01",
          claimSchema: "disease_clearance",
          metricValue: 0,
          secondaryFlag: 0,
        },
        {
          issuerId: "hip-city-path-02",
          claimSchema: "eligibility_check",
          metricValue: 1992,
          secondaryFlag: 1,
          birthYear: 1992,
        },
      ];

      const issued: IssuedInboxItem[] = [];
      for (const spec of starterSpecs) {
        const res = await fetch("/api/lab/issue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...spec,
            abhaAddress,
            patientName: displayName,
            patientSecretHash: secretHash,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { item: IssuedInboxItem };
          issued.push(data.item);
        }
      }

      return saveInboxItemsToVault(issued, key);
    },
    [saveInboxItemsToVault]
  );

  const createVault = useCallback(
    async ({
      displayName,
      abhaAddress,
      pin,
      seedStarter = true,
    }: {
      displayName: string;
      abhaAddress: string;
      pin: string;
      seedStarter?: boolean;
    }) => {
      await db.records.clear();
      await db.proofs.clear();

      const saltB64 = generateSaltB64();
      const saltBytes = decodeSaltB64(saltB64);
      const key = await deriveWrappingKeyFromPin(pin, saltBytes);
      const verifierHash = await hashPinVerifier(pin, saltBytes);
      const masterSecret = randomHex(24);
      const secretHash = await derivePatientSecretHash(abhaAddress, masterSecret);

      const { ciphertextB64, ivB64 } = await encryptWithPinKey(key, masterSecret);

      const newProfile: VaultProfileRow = {
        id: "primary",
        abhaAddress,
        displayName,
        language: "hi",
        pinSaltB64: saltB64,
        pinVerifierHashB64: verifierHash,
        encryptedMasterSecretB64: ciphertextB64,
        masterSecretIvB64: ivB64,
        createdAt: Date.now(),
      };

      await db.profile.put(newProfile);
      setProfile(newProfile);
      setWrappingKey(key);
      setPatientSecretHex(masterSecret);
      setPatientSecretHash(secretHash);
      setProofs([]);
      localStorage.setItem("prana_active_abha", abhaAddress);
      localStorage.setItem("prana_active_name", displayName);
      localStorage.setItem("prana_active_secret_hash", secretHash);

      if (seedStarter) {
        await seedReportsWithContext(abhaAddress, displayName, secretHash, key);
      } else {
        setRecords([]);
      }
    },
    [seedReportsWithContext]
  );

  const unlockWithPin = useCallback(
    async (pin: string): Promise<boolean> => {
      const row = await db.profile.get("primary");
      if (!row) return false;
      const saltBytes = decodeSaltB64(row.pinSaltB64);
      const candidateHash = await hashPinVerifier(pin, saltBytes);
      if (candidateHash !== row.pinVerifierHashB64) {
        return false;
      }
      const key = await deriveWrappingKeyFromPin(pin, saltBytes);
      const masterSecret = await decryptWithPinKey(
        key,
        row.encryptedMasterSecretB64,
        row.masterSecretIvB64
      );
      const secretHash = await derivePatientSecretHash(row.abhaAddress, masterSecret);

      setProfile(row);
      setWrappingKey(key);
      setPatientSecretHex(masterSecret);
      setPatientSecretHash(secretHash);
      localStorage.setItem("prana_active_abha", row.abhaAddress);
      localStorage.setItem("prana_active_name", row.displayName);
      localStorage.setItem("prana_active_secret_hash", secretHash);

      await decryptAllRecords(key);
      await refreshProofs();
      return true;
    },
    [decryptAllRecords, refreshProofs]
  );

  const enrollBiometric = useCallback(async (): Promise<boolean> => {
    if (!profile || !window.PublicKeyCredential) return false;
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const userId = new TextEncoder().encode(profile.abhaAddress);
      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: "Prana Health Locker" },
          user: { id: userId, name: profile.abhaAddress, displayName: profile.displayName },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
          },
          timeout: 60000,
        },
      });
      if (!cred) return false;
      await db.profile.update("primary", { webauthnCredentialId: cred.id });
      await loadProfile();
      return true;
    } catch {
      return false;
    }
  }, [loadProfile, profile]);

  const unlockWithBiometric = useCallback(async (): Promise<boolean> => {
    if (!profile?.webauthnCredentialId || !window.PublicKeyCredential) return false;
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          userVerification: "required",
          timeout: 60000,
        },
      });
      return Boolean(assertion);
    } catch {
      return false;
    }
  }, [profile]);

  const lockVault = useCallback(() => {
    setWrappingKey(null);
    setPatientSecretHex(null);
    setPatientSecretHash(null);
    setRecords([]);
    setProofs([]);
  }, []);

  // Auto-lock after 5 minutes of inactivity when vault is unlocked
  useEffect(() => {
    if (!wrappingKey) return;
    let timer = window.setTimeout(() => {
      lockVault();
    }, AUTO_LOCK_MS);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        lockVault();
      }, AUTO_LOCK_MS);
    };

    window.addEventListener("pointerdown", resetTimer);
    window.addEventListener("keydown", resetTimer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", resetTimer);
      window.removeEventListener("keydown", resetTimer);
    };
  }, [lockVault, wrappingKey]);

  const refreshRecords = useCallback(async () => {
    if (!wrappingKey) return;
    await decryptAllRecords(wrappingKey);
  }, [decryptAllRecords, wrappingKey]);

  const fetchFromLabInbox = useCallback(async (): Promise<number> => {
    if (!profile || !wrappingKey) return 0;
    const res = await fetch(
      `/api/inbox?abhaAddress=${encodeURIComponent(profile.abhaAddress)}`
    );
    if (!res.ok) return 0;
    const data = (await res.json()) as { items: IssuedInboxItem[] };
    if (!data.items || data.items.length === 0) return 0;
    return saveInboxItemsToVault(data.items, wrappingKey);
  }, [profile, saveInboxItemsToVault, wrappingKey]);

  const seedStarterReports = useCallback(async (): Promise<number> => {
    if (!profile || !wrappingKey || !patientSecretHash) return 0;
    return seedReportsWithContext(
      profile.abhaAddress,
      profile.displayName,
      patientSecretHash,
      wrappingKey
    );
  }, [patientSecretHash, profile, seedReportsWithContext, wrappingKey]);

  const exportEncryptedBackup = useCallback(async (): Promise<string> => {
    const prof = await db.profile.get("primary");
    if (!prof) {
      throw new Error("No local vault profile found to export");
    }
    const encryptedRecords = await db.records.toArray();
    const savedProofs = await db.proofs.toArray();
    const backup: EncryptedPranaBackup = {
      v: 1,
      exportedAt: Date.now(),
      profile: prof,
      records: encryptedRecords,
      proofs: savedProofs,
    };
    return JSON.stringify(backup, null, 2);
  }, []);

  const importEncryptedBackup = useCallback(
    async (rawJson: string): Promise<void> => {
      const parsed = JSON.parse(rawJson) as EncryptedPranaBackup;
      if (
        parsed.v !== 1 ||
        !parsed.profile?.id ||
        !Array.isArray(parsed.records)
      ) {
        throw new Error("Invalid .prana encrypted backup file");
      }
      await db.transaction("rw", db.profile, db.records, db.proofs, async () => {
        await db.profile.clear();
        await db.records.clear();
        await db.proofs.clear();
        await db.profile.put({ ...parsed.profile, id: "primary" });
        if (parsed.records.length > 0) {
          await db.records.bulkPut(parsed.records);
        }
        if (Array.isArray(parsed.proofs) && parsed.proofs.length > 0) {
          await db.proofs.bulkPut(parsed.proofs);
        }
      });
      lockVault();
      await loadProfile();
    },
    [loadProfile, lockVault]
  );

  return (
    <VaultSessionContext.Provider
      value={{
        hasProfile: Boolean(profile),
        isLoading,
        isUnlocked: Boolean(wrappingKey && patientSecretHash),
        profile,
        patientSecretHex,
        patientSecretHash,
        records,
        proofs,
        createVault,
        unlockWithPin,
        unlockWithBiometric,
        enrollBiometric,
        lockVault,
        refreshRecords,
        refreshProofs,
        fetchFromLabInbox,
        seedStarterReports,
        exportEncryptedBackup,
        importEncryptedBackup,
      }}
    >
      {children}
    </VaultSessionContext.Provider>
  );
}

export function useVaultSession() {
  const ctx = useContext(VaultSessionContext);
  if (!ctx) {
    throw new Error("useVaultSession must be used within VaultSessionProvider");
  }
  return ctx;
}
