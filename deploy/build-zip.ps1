<#
.SYNOPSIS
    Builds the single Azure App Service deploy package for ArsaDuragi.

.DESCRIPTION
    - Frontend: npm ci, tests, production build (the site calls the API on the same host under /api).
    - Backend: tests, dotnet publish for linux-x64 (framework-dependent, .NET 10): only the native libraries
      Azure App Service (Linux) needs are packed, not those of every other platform.
    - Package: the published API at the archive root, the React build under wwwroot/.
    - Never packed: uploaded photos, appsettings.Development.json, .env files, user secrets, keys, certificates.
    - The finished archive is opened again and checked: required files present, forbidden files absent,
      no password, key or connection string in any appsettings*.json. A failed check deletes the archive.

    Entries are written in a fixed order with the commit time as timestamp, so the same commit built with the
    same SDK and packages gives the same package.

.PARAMETER SkipTests
    Skip the frontend and backend tests (not recommended for a release).

.PARAMETER OutputDir
    Where the publish folder and the zip are written. Default: <repo>/artifacts (ignored by git).

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File deploy\build-zip.ps1
#>
[CmdletBinding()]
param(
    [switch]$SkipTests,
    [string]$OutputDir
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$repo = Split-Path -Parent $PSScriptRoot
if (-not $OutputDir) { $OutputDir = Join-Path $repo 'artifacts' }
$frontend = Join-Path $repo 'Frontend'
$backend = Join-Path $repo 'Backend'
$solution = Join-Path $backend 'ArsaDuragi.sln'
$apiProject = Join-Path $backend 'ArsaDuragi.API\ArsaDuragi.API.csproj'

function Invoke-Step([string]$Title, [scriptblock]$Action) {
    Write-Host "==> $Title" -ForegroundColor Cyan
    $global:LASTEXITCODE = 0
    & $Action
    if ($LASTEXITCODE -ne 0) { throw "$Title failed (exit code $LASTEXITCODE)." }
}

# Returns "Section:Key" for every secret-looking value that is not empty.
function Find-Secrets($Node, [string]$Path) {
    if ($null -eq $Node) { return }
    if ($Node -is [System.Management.Automation.PSCustomObject]) {
        foreach ($property in $Node.PSObject.Properties) {
            $child = if ($Path) { "${Path}:$($property.Name)" } else { $property.Name }
            $secretName = $property.Name -match '^(Secret|Password|AdminPassword|SecretAccessKey|AccessKeyId|ProxySecret|ApiKey)$'
            $connectionString = $child -like 'ConnectionStrings:*'
            if (($secretName -or $connectionString) -and ($property.Value -is [string]) -and $property.Value.Trim()) { $child }
            Find-Secrets $property.Value $child
        }
    }
    elseif (($Node -is [System.Collections.IEnumerable]) -and -not ($Node -is [string])) {
        foreach ($item in $Node) { Find-Secrets $item $Path }
    }
}

# --- source version ---------------------------------------------------------------------------------------------
Push-Location $repo
try {
    $commit = (git rev-parse --short HEAD).Trim()
    $commitTime = [DateTimeOffset]::FromUnixTimeSeconds([long](git log -1 --format=%ct).Trim())
    $dirty = git status --porcelain
}
finally { Pop-Location }
if ($dirty) { Write-Warning "There are uncommitted changes: the package will not match commit $commit exactly." }
Write-Host "Building ArsaDuragi $commit" -ForegroundColor Green

# --- frontend ---------------------------------------------------------------------------------------------------
$savedApiBase = $env:VITE_API_BASE_URL
Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue # same host: the default /api is used
Push-Location $frontend
try {
    Invoke-Step 'Frontend: npm ci' { npm ci --no-audit --no-fund }
    if (-not $SkipTests) { Invoke-Step 'Frontend: tests' { npm test } }
    Invoke-Step 'Frontend: build' { npm run build }
}
finally {
    Pop-Location
    if ($savedApiBase) { $env:VITE_API_BASE_URL = $savedApiBase }
}
$dist = Join-Path $frontend 'dist'
if (-not (Test-Path (Join-Path $dist 'index.html'))) { throw 'Frontend build did not produce dist/index.html.' }

# --- backend ----------------------------------------------------------------------------------------------------
if (-not $SkipTests) { Invoke-Step 'Backend: tests' { dotnet test $solution -c Release } }

$publishDir = Join-Path $OutputDir 'publish'
if (Test-Path $publishDir) { Remove-Item $publishDir -Recurse -Force }
New-Item -ItemType Directory -Force $publishDir | Out-Null
Invoke-Step 'Backend: publish' {
    dotnet publish $apiProject -c Release -o $publishDir -r linux-x64 --self-contained false -p:UseAppHost=false
}
$publishDir = (Resolve-Path $publishDir).Path

# --- assemble ---------------------------------------------------------------------------------------------------
Write-Host '==> Assemble package folder' -ForegroundColor Cyan
$wwwroot = Join-Path $publishDir 'wwwroot'
New-Item -ItemType Directory -Force $wwwroot | Out-Null
# Photos are never deployed: on App Service they live in /home/data/uploads and must not be overwritten.
Remove-Item (Join-Path $wwwroot 'uploads') -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item (Join-Path $dist '*') $wwwroot -Recurse -Force
Remove-Item (Join-Path $wwwroot '_headers') -Force -ErrorAction SilentlyContinue # Cloudflare Pages only
Remove-Item (Join-Path $publishDir 'appsettings.Development.json') -Force -ErrorAction SilentlyContinue

# --- zip --------------------------------------------------------------------------------------------------------
$zipPath = Join-Path (Resolve-Path $OutputDir).Path "ArsaDuragi-$commit.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Write-Host "==> Create $zipPath" -ForegroundColor Cyan

$files = @(Get-ChildItem $publishDir -Recurse -File | ForEach-Object {
    [pscustomobject]@{
        Full  = $_.FullName
        Entry = $_.FullName.Substring($publishDir.Length).TrimStart('\', '/').Replace('\', '/') # Linux needs '/'
    }
})
$files = @($files | Sort-Object -Property Entry -CaseSensitive)

$stream = [System.IO.File]::Open($zipPath, [System.IO.FileMode]::CreateNew)
$archive = New-Object System.IO.Compression.ZipArchive($stream, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($file in $files) {
        $entry = $archive.CreateEntry($file.Entry, [System.IO.Compression.CompressionLevel]::Optimal)
        $entry.LastWriteTime = $commitTime
        $target = $entry.Open()
        try {
            $source = [System.IO.File]::OpenRead($file.Full)
            try { $source.CopyTo($target) } finally { $source.Dispose() }
        }
        finally { $target.Dispose() }
    }
}
finally {
    $archive.Dispose()
    $stream.Dispose()
}

# --- verify the archive itself ----------------------------------------------------------------------------------
Write-Host '==> Verify archive' -ForegroundColor Cyan
$problems = New-Object System.Collections.Generic.List[string]
$archive = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
try {
    $names = @($archive.Entries | ForEach-Object { $_.FullName })

    # libSkiaSharp.so: image processing on Azure App Service (Linux x64).
    foreach ($required in @('ArsaDuragi.API.dll', 'ArsaDuragi.API.runtimeconfig.json', 'appsettings.json', 'wwwroot/index.html',
                            'libSkiaSharp.so')) {
        if ($names -notcontains $required) { $problems.Add("missing: $required") }
    }
    if (-not ($names | Where-Object { $_ -like 'wwwroot/assets/*.js' })) { $problems.Add('missing: wwwroot/assets/*.js') }

    # Windows / macOS native libraries mean the publish was not for linux-x64.
    $forbidden = '(^|/)\.env(\.|$)|\.user$|(^|/)secrets\.json$|\.(pfx|pem|key|p12)$|^wwwroot/uploads/|appsettings\.Development\.json$|\\|libSkiaSharp\.(dll|dylib)$'
    foreach ($name in $names) {
        if ($name -match $forbidden) { $problems.Add("must not be packed: $name") }
    }

    foreach ($entry in @($archive.Entries | Where-Object { $_.FullName -match '^appsettings[^/]*\.json$' })) {
        $reader = New-Object System.IO.StreamReader($entry.Open())
        try { $json = $reader.ReadToEnd() } finally { $reader.Dispose() }
        foreach ($secret in @(Find-Secrets ($json | ConvertFrom-Json) '')) {
            if ($secret) { $problems.Add("$($entry.FullName) has a value for $secret (set it in App Service configuration instead)") }
        }
    }

    # The site must call the API on its own host (/api), never a development server such as http://localhost:5080.
    # A bare "http://localhost" (no port) is fine: React Router uses it internally as a base for parsing URLs.
    foreach ($entry in @($archive.Entries | Where-Object { $_.FullName -like 'wwwroot/assets/*.js' })) {
        $reader = New-Object System.IO.StreamReader($entry.Open())
        try { $js = $reader.ReadToEnd() } finally { $reader.Dispose() }
        if ($js -match 'https?://(localhost|127\.0\.0\.1):\d+') { $problems.Add("$($entry.FullName) contains a development address ($($Matches[0]))") }
    }
    $entryCount = $names.Count
}
finally { $archive.Dispose() }

if ($problems.Count -gt 0) {
    Remove-Item $zipPath -Force
    $problems | ForEach-Object { Write-Host "  x $_" -ForegroundColor Red }
    throw "Package check failed ($($problems.Count) problem(s)); the archive was deleted."
}

$hash = (Get-FileHash $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
$sizeMb = [math]::Round((Get-Item $zipPath).Length / 1MB, 2)
Write-Host ''
Write-Host 'Package ready' -ForegroundColor Green
Write-Host "  File    : $zipPath"
Write-Host "  Commit  : $commit"
Write-Host "  Entries : $entryCount"
Write-Host "  Size    : $sizeMb MB"
Write-Host "  SHA256  : $hash"
