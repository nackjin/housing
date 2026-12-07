# Sync website/dist into good1004-frontend-build by content, not a blind wipe-and-copy.
# Only files whose content actually changed get a new timestamp, so FileZilla's
# date column correctly shows which files really need re-uploading.
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$src = Join-Path $repoRoot "website\dist"
$dst = Join-Path $repoRoot "good1004-frontend-build"

if (-not (Test-Path $src)) { throw "Build output not found at $src - run 'npm run build' in website\ first." }
if (-not (Test-Path $dst)) { New-Item -ItemType Directory -Path $dst | Out-Null }

$srcFiles = Get-ChildItem -Path $src -Recurse -File
$changed = @()
$unchanged = @()
$added = @()

foreach ($f in $srcFiles) {
    $rel = $f.FullName.Substring($src.Length + 1)
    $dstPath = Join-Path $dst $rel
    $dstDir = Split-Path $dstPath -Parent
    if (-not (Test-Path $dstDir)) { New-Item -ItemType Directory -Path $dstDir -Force | Out-Null }

    if (Test-Path $dstPath) {
        $srcHash = (Get-FileHash $f.FullName -Algorithm SHA256).Hash
        $dstHash = (Get-FileHash $dstPath -Algorithm SHA256).Hash
        if ($srcHash -ne $dstHash) {
            Copy-Item $f.FullName $dstPath -Force
            $changed += $rel
        } else {
            $unchanged += $rel
        }
    } else {
        Copy-Item $f.FullName $dstPath -Force
        $added += $rel
    }
}

# Remove files from the deploy folder that no longer exist in dist (old hashed chunks etc.)
$dstFiles = Get-ChildItem -Path $dst -Recurse -File
$removed = @()
foreach ($f in $dstFiles) {
    $rel = $f.FullName.Substring($dst.Length + 1)
    $srcPath = Join-Path $src $rel
    if (-not (Test-Path $srcPath)) {
        Remove-Item $f.FullName -Force
        $removed += $rel
    }
}

Write-Host "New files:" ($added -join ', ')
Write-Host "Changed files:" ($changed -join ', ')
Write-Host "Removed files:" ($removed -join ', ')
Write-Host "Unchanged (timestamp kept):" $unchanged.Count "files"
