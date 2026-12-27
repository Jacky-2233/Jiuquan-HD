param(
  [Parameter(Mandatory=$true)][ValidateSet("Before","After")][string]$Stage,
  [string]$KspRoot = $PSScriptRoot
)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path -LiteralPath $KspRoot).Path
if (!(Test-Path -LiteralPath (Join-Path $root "GameData/RealSolarSystem") -PathType Container)) {throw "Select a legacy RealSolarSystem GameData installation."}
foreach ($folder in "Sol-Configs","SolSystem") {
  if (Test-Path -LiteralPath (Join-Path $root "GameData/$folder") -PathType Container) {throw "Sol was detected. Use a separate legacy RSS installation."}
}
$manifest = if ($Stage -eq "Before") { "Base-SHA256.txt" } else { "RSS-SHA256.txt" }
function Get-JiuquanArchiveDigest {
  param([Parameter(Mandatory=$true)][string]$FilePath)
  $algorithm = [System.Security.Cryptography.SHA256]::Create()
  try {
    $stream = [System.IO.File]::OpenRead($FilePath)
    try {
      return [System.BitConverter]::ToString($algorithm.ComputeHash($stream)).Replace("-", "")
    }
    finally { $stream.Dispose() }
  }
  finally { $algorithm.Dispose() }
}
$count = 0
$failed = 0
foreach ($line in (Get-Content -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot $manifest))) {
  if ($line -notmatch '^([0-9a-f]{64})  ((?:GameData|Ships)/[^:]+)$') {throw "Invalid checksum list."}
  $expected = $Matches[1]
  $name = $Matches[2]
  if ($name.Contains("..") -or $name.Contains("\")) {throw "Invalid file path."}
  $file = Join-Path $root $name
  if (!(Test-Path -LiteralPath $file -PathType Leaf) -or (Get-JiuquanArchiveDigest -FilePath $file) -ne $expected) {
    Write-Warning "Missing or changed file $name"
    $failed++
  }
  $count++
}
if (!$count -or $failed) {throw "$failed differences in $count files. Use the full RSS-legacy package."}
Write-Output "$Stage OK ($count files)"
