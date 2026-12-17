$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
Set-Location $Root

$CircomExe = Join-Path $Root "bin\circom.exe"
if (-not (Test-Path $CircomExe)) {
    throw "Missing $CircomExe. Download circom-windows-amd64.exe to bin\circom.exe first."
}

New-Item -ItemType Directory -Force -Path "circuits\ptau", "circuits\build", "public\zk" | Out-Null

$PtauFinal = "circuits\ptau\pot14_final.ptau"
if (-not (Test-Path $PtauFinal)) {
    Write-Host "Generating local Powers of Tau (bn128, power 14)..."
    npx snarkjs powersoftau new bn128 14 circuits\ptau\pot14_0000.ptau -v
    if ($LASTEXITCODE -ne 0) { throw "powersoftau new failed" }

    npx snarkjs powersoftau contribute circuits\ptau\pot14_0000.ptau circuits\ptau\pot14_0001.ptau --name="Prana Ceremony" -v -e="prana-abdm-zk-2026-entropy"
    if ($LASTEXITCODE -ne 0) { throw "powersoftau contribute failed" }

    npx snarkjs powersoftau prepare phase2 circuits\ptau\pot14_0001.ptau $PtauFinal -v
    if ($LASTEXITCODE -ne 0) { throw "powersoftau prepare phase2 failed" }

    Remove-Item "circuits\ptau\pot14_0000.ptau", "circuits\ptau\pot14_0001.ptau" -Force
}

$Circuits = @("disease_clearance", "sugar_range", "eligibility_check")

foreach ($Name in $Circuits) {
    Write-Host "=== Compiling $Name.circom ==="
    & $CircomExe "circuits\$Name.circom" --r1cs --wasm --sym -l node_modules -o "circuits\build"
    if ($LASTEXITCODE -ne 0) { throw "Circom compile failed for $Name" }

    Write-Host "=== Groth16 Setup for $Name ==="
    npx snarkjs groth16 setup "circuits\build\$Name.r1cs" $PtauFinal "circuits\build\${Name}_0000.zkey"
    if ($LASTEXITCODE -ne 0) { throw "groth16 setup failed for $Name" }

    npx snarkjs zkey contribute "circuits\build\${Name}_0000.zkey" "public\zk\${Name}_final.zkey" --name="Prana Hackathon" -v -e="prana-$Name-entropy-2026"
    if ($LASTEXITCODE -ne 0) { throw "zkey contribute failed for $Name" }

    npx snarkjs zkey export verificationkey "public\zk\${Name}_final.zkey" "public\zk\${Name}_vkey.json"
    if ($LASTEXITCODE -ne 0) { throw "export verificationkey failed for $Name" }

    Copy-Item "circuits\build\${Name}_js\${Name}.wasm" "public\zk\${Name}.wasm" -Force
}

Write-Host "All circuits compiled and exported to public\zk\ successfully."
