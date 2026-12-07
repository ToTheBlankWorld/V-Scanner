# Build the complete Windows desktop product:
#   1. compile the Python engine sidecar (Nuitka) into electron/resources/backend
#   2. install renderer dependencies
#   3. build the Electron app
#   4. produce the per-user NSIS installer with electron-builder
#
# Prerequisites: Python 3.12 with Nuitka + a C toolchain (Nuitka's MinGW64 is
# fetched automatically), Node 20+, and npm.
#
# Usage:
#   powershell -File scripts/build-windows.ps1 [-SkipBackend] [-SkipInstall]

param(
    [switch]$SkipBackend,
    [switch]$SkipInstall
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Push-Location $repo
try {
    if (-not $SkipBackend) {
        Write-Host "[1/4] Compiling the Python engine sidecar (Nuitka)…" -ForegroundColor Cyan
        py -3.12 -m packaging_backend.build_backend
        if ($LASTEXITCODE -ne 0) { throw "backend build failed ($LASTEXITCODE)" }
    }

    Push-Location "$repo\electron"
    try {
        if (-not $SkipInstall) {
            Write-Host "[2/4] Installing renderer dependencies…" -ForegroundColor Cyan
            npm ci
            if ($LASTEXITCODE -ne 0) { throw "npm ci failed ($LASTEXITCODE)" }
        }

        Write-Host "[3/4] Building the Electron app…" -ForegroundColor Cyan
        npm run build
        if ($LASTEXITCODE -ne 0) { throw "electron build failed ($LASTEXITCODE)" }

        Write-Host "[4/4] Packaging the NSIS installer…" -ForegroundColor Cyan
        npx electron-builder --win nsis
        if ($LASTEXITCODE -ne 0) { throw "electron-builder failed ($LASTEXITCODE)" }
    }
    finally {
        Pop-Location
    }

    Write-Host "Done. Installer under electron\release\" -ForegroundColor Green
}
finally {
    Pop-Location
}
