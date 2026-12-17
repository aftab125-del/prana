pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/eddsaposeidon.circom";
include "circomlib/circuits/comparators.circom";

/*
 * SugarRange:
 * Proves a trusted ABDM Lab (HIP) signed an HbA1c reading (hba1cScaled = % * 10)
 * that is <= maxThreshold (e.g., 65 for 6.5%), without revealing exact reading.
 */
template SugarRange() {
    // Public inputs
    signal input labAx;
    signal input labAy;
    signal input expectedRecordType;
    signal input maxThreshold;
    signal input minIssuedAt;
    signal input verifierNonce;

    // Private witness inputs
    signal input patientSecretHash;
    signal input recordType;
    signal input hba1cScaled;
    signal input secondaryFlag;
    signal input issuedAt;
    signal input salt;
    signal input S;
    signal input R8x;
    signal input R8y;

    // Public output
    signal output nullifier;

    // 1. Assert record type matches
    recordType === expectedRecordType;

    // 2. Assert hba1cScaled <= maxThreshold (16-bit safe range)
    component lteSugar = LessEqThan(16);
    lteSugar.in[0] <== hba1cScaled;
    lteSugar.in[1] <== maxThreshold;
    lteSugar.out === 1;

    // 3. Assert record freshness (issuedAt >= minIssuedAt)
    component gteDate = GreaterEqThan(64);
    gteDate.in[0] <== issuedAt;
    gteDate.in[1] <== minIssuedAt;
    gteDate.out === 1;

    // 4. Compute Poseidon claim commitment
    component hasher = Poseidon(6);
    hasher.inputs[0] <== patientSecretHash;
    hasher.inputs[1] <== recordType;
    hasher.inputs[2] <== hba1cScaled;
    hasher.inputs[3] <== secondaryFlag;
    hasher.inputs[4] <== issuedAt;
    hasher.inputs[5] <== salt;

    // 5. Verify Lab BabyJubJub EdDSA signature over claim hash
    component sigVerifier = EdDSAPoseidonVerifier();
    sigVerifier.enabled <== 1;
    sigVerifier.Ax <== labAx;
    sigVerifier.Ay <== labAy;
    sigVerifier.S <== S;
    sigVerifier.R8x <== R8x;
    sigVerifier.R8y <== R8y;
    sigVerifier.M <== hasher.out;

    // 6. Bind proof to verifierNonce via nullifier
    component nullHash = Poseidon(2);
    nullHash.inputs[0] <== patientSecretHash;
    nullHash.inputs[1] <== verifierNonce;
    nullifier <== nullHash.out;
}

component main {public [labAx, labAy, expectedRecordType, maxThreshold, minIssuedAt, verifierNonce]} = SugarRange();
