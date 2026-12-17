declare module "snarkjs" {
  export namespace groth16 {
    function fullProve(
      input: Record<string, string | number>,
      wasmFile: string | Uint8Array,
      zkeyFile: string | Uint8Array
    ): Promise<{ proof: any; publicSignals: string[] }>;

    function verify(
      vkey: unknown,
      publicSignals: string[],
      proof: unknown
    ): Promise<boolean>;
  }
}

declare module "circomlibjs" {
  export interface PoseidonFn {
    (inputs: Array<bigint | number | string>): Uint8Array;
    F: {
      toObject(val: Uint8Array): bigint;
      toString(val: Uint8Array): string;
    };
  }

  export interface EddsaModule {
    F: {
      toObject(val: Uint8Array): bigint;
      toString(val: Uint8Array): string;
    };
    prv2pub(prvKey: Uint8Array): [Uint8Array, Uint8Array];
    signPoseidon(
      prvKey: Uint8Array,
      msg: Uint8Array
    ): { R8: [Uint8Array, Uint8Array]; S: bigint };
  }

  export function buildPoseidon(): Promise<PoseidonFn>;
  export function buildEddsa(): Promise<EddsaModule>;
}
