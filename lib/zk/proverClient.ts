import type { CircuitId, Groth16Proof } from "./types";
import type {
  ProverWorkerRequest,
  ProverWorkerResponse,
} from "@/workers/zkProver.worker";

let workerInstance: Worker | null = null;

function getProverWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new Worker(
      new URL("../../workers/zkProver.worker.ts", import.meta.url),
      { type: "module" }
    );
  }
  return workerInstance;
}

export function generateProofInWorker(
  circuitId: CircuitId,
  inputs: Record<string, string | number>
): Promise<{ proof: Groth16Proof; publicSignals: string[] }> {
  return new Promise((resolve, reject) => {
    const worker = getProverWorker();
    const requestId = `${circuitId}-${Date.now()}-${Math.random()}`;

    const handleMessage = (event: MessageEvent<ProverWorkerResponse>) => {
      if (event.data.id !== requestId) return;
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
      if (event.data.ok && event.data.proof && event.data.publicSignals) {
        resolve({
          proof: event.data.proof as Groth16Proof,
          publicSignals: event.data.publicSignals,
        });
      } else {
        reject(new Error(event.data.error || "Proof generation failed"));
      }
    };

    const handleError = (err: ErrorEvent) => {
      worker.removeEventListener("message", handleMessage);
      worker.removeEventListener("error", handleError);
      reject(new Error(err.message || "Worker error"));
    };

    worker.addEventListener("message", handleMessage);
    worker.addEventListener("error", handleError);

    const payload: ProverWorkerRequest = { id: requestId, circuitId, inputs };
    worker.postMessage(payload);
  });
}
