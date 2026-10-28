# scripts/verify-hygiene.ps1
# Automates detection of personal workstation absolute file paths and personal workspace IDs in repository documentation and code.

param(
    [string]$Path = "."
)

$ErrorActionPreference = "Stop"
$failures = @()

# Forbidden patterns that must never be committed to shared repository files
$forbiddenPatterns = @(
    @{ Pattern = 'file:\/\/\/[a-zA-Z]:'; Reason = "Workstation absolute file URI scheme (e.g. file:///c:/...)" },
    @{ Pattern = '[a-zA-Z]:[\\\/]Users[\\\/][a-zA-Z0-9_\-\.]+'; Reason = "Local Windows user directory path (e.g. C:\Users\...)" },
    @{ Pattern = '\/(Users|home)\/[a-zA-Z0-9_\-\.]+\/(Desktop|projects|source|repos|workspace|code)'; Reason = "Local Unix/macOS user directory path (e.g. /Users/name/...)" },
    @{ Pattern = '1219842954099005|1219843343146507'; Reason = "Personal Asana workspace or project GID" }
)

# Target file extensions to scan
$includeExtensions = @("*.md", "*.ts", "*.tsx", "*.cs", "*.json", "*.yml", "*.yaml")
$excludeDirs = @("\.git\", "\node_modules\", "\bin\", "\obj\", "\.next\", "\.tempmediaStorage\")

Write-Host "Scanning repository for workstation paths and hygiene violations..." -ForegroundColor Cyan

$files = Get-ChildItem -Path $Path -Recurse -File -Include $includeExtensions | Where-Object {
    $filePath = $_.FullName
    $skip = $false
    foreach ($exclude in $excludeDirs) {
        if ($filePath -match [regex]::Escape($exclude)) {
            $skip = $true
            break
        }
    }
    # Skip this verification script itself
    if ($_.Name -eq "verify-hygiene.ps1") { $skip = $true }
    -not $skip
}

foreach ($file in $files) {
    $lines = Get-Content $file.FullName -ErrorAction SilentlyContinue
    $lineNum = 1
    foreach ($line in $lines) {
        foreach ($item in $forbiddenPatterns) {
            if ($line -match $item.Pattern) {
                $relativeFilePath = $file.FullName.Replace((Get-Location).Path, "").TrimStart("\/")
                $failures += [PSCustomObject]@{
                    File    = $relativeFilePath
                    Line    = $lineNum
                    Reason  = $item.Reason
                    Content = $line.Trim()
                }
            }
        }
        $lineNum++
    }
}

if ($failures.Count -gt 0) {
    Write-Host "`n[ERROR] Found $($failures.Count) hygiene violations in tracked repository files:" -ForegroundColor Red
    foreach ($fail in $failures) {
        Write-Host "  -> $($fail.File):$($fail.Line) - $($fail.Reason)" -ForegroundColor Yellow
        Write-Host "     $($fail.Content)" -ForegroundColor DarkGray
    }
    Write-Host "`nPlease use repository-relative links (e.g. skillos-web/docs/02-architecture.md) instead of absolute local workstation paths." -ForegroundColor Red
    exit 1
} else {
    Write-Host "[SUCCESS] All repository documents and code files adhere to workspace hygiene standards (0 violations)." -ForegroundColor Green
    exit 0
}
