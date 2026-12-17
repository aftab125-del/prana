/// <reference lib="webworker" />
import * as snarkjs from "snarkjs";
import type { CircuitId } from "@/lib/zk/types";

export interface ProverWorkerRequest {
  id: string;
  circuitId: CircuitId;
  inputs: Record<string, string | number>;
}

export interface ProverWorkerResponse {
  id: string;
  ok: boolean;
  proof?: unknown;
  publicSignals?: string[];
  error?: string;
}

self.onmessage = async (event: MessageEvent<ProverWorkerRequest>) => {
  const { id, circuitId, inputs } = event.data;
  try {
    const wasmUrl = `/zk/${circuitId}.wasm`;
    const zkeyUrl = `/zk/${circuitId}_final.zkey`;
    const { proof, publicSignals } = await snarkjs.groth16.fullProve(
      inputs,
      wasmUrl,
      zkeyUrl
    );
    const response: ProverWorkerResponse = {
      id,
      ok: true,
      proof,
      publicSignals,
    };
    self.postMessage(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "ZK proof generation failed";
    const response: ProverWorkerResponse = {
      id,
      ok: false,
      error: message,
    };
    self.postMessage(response);
  }
};
