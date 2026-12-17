"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { db, type DecryptedHealthRecord, type VaultProfileRow } from "./db";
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

interface VaultSessionContextValue {
  hasProfile: boolean;
  isLoading: boolean;
  isUnlocked: boolean;
  profile: VaultProfileRow | null;
  patientSecretHex: string | null;
  patientSecretHash: string | null;
  records: DecryptedHealthRecord[];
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
  fetchFromLabInbox: () => Promise<number>;
  seedStarterReports: () => Promise<number>;
}

const VaultSessionContext = createContext<VaultSessionContextValue | null>(null);

export function VaultSessionProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [profile, setProfile] = useState<VaultProfileRow | null>(null);
  const [wrappingKey, setWrappingKey] = useState<CryptoKey | null>(null);
  const [patientSecretHex, setPatientSecretHex] = useState<string | null>(null);
  const [patientSecretHash, setPatientSecretHash] = useState<string | null>(null);
  const [records, setRecords] = useState<DecryptedHealthRecord[]>([]);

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
          metricValue: 59, // 5.9% HbA1c
          secondaryFlag: 0,
        },
        {
          issuerId: "hip-rampur-phc-01",
          claimSchema: "disease_clearance",
          metricValue: 0, // Negative / Clear
          secondaryFlag: 0,
        },
        {
          issuerId: "hip-city-path-02",
          claimSchema: "eligibility_check",
          metricValue: 1992, // Birth year -> 18+
          secondaryFlag: 1, // Immunized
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
      return true;
    },
    [decryptAllRecords]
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
  }, []);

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
        createVault,
        unlockWithPin,
        unlockWithBiometric,
        enrollBiometric,
        lockVault,
        refreshRecords,
        fetchFromLabInbox,
        seedStarterReports,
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
