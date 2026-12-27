param([Parameter(Mandatory=$true)][string]$Ksp,[string]$OutDir)
$ErrorActionPreference = "Stop"
if (!$OutDir) { $OutDir=Join-Path $PSScriptRoot "bin" }
$dir=[IO.Directory]::CreateDirectory($OutDir).FullName
$managed=(Resolve-Path -LiteralPath (Join-Path $Ksp "KSP_x64_Data/Managed")).Path
$kk=(Resolve-Path -LiteralPath (Join-Path $Ksp "GameData/KerbalKonstructs/KerbalKonstructs.dll")).Path
$csc=Join-Path $env:WINDIR "Microsoft.NET/Framework64/v4.0.30319/csc.exe"
$shared=@("/nologo","/target:library","/optimize+","/reference:$managed\Assembly-CSharp.dll","/reference:$managed\UnityEngine.dll","/reference:$managed\UnityEngine.CoreModule.dll","/reference:$managed\UnityEngine.PhysicsModule.dll")
& $csc @shared "/reference:$kk" "/reference:$managed\UnityEngine.UI.dll" "/resource:$PSScriptRoot\Fixtures.csv,Jiuquan.Fixtures" "/out:$dir\JiuquanNight.dll" "$PSScriptRoot\JiuquanNight.cs"
if ($LASTEXITCODE -ne 0) { throw "Night build failed" }
& $csc @shared "/reference:$managed\UnityEngine.AnimationModule.dll" "/reference:$managed\UnityEngine.UI.dll" "/out:$dir\JiuquanVAB.dll" "$PSScriptRoot\JQPadController.cs"
if ($LASTEXITCODE -ne 0) { throw "VAB build failed" }
$kop=Join-Path $Ksp "GameData/Kopernicus/Plugins"
& $csc @shared "/reference:$kop\Kopernicus.dll" "/reference:$kop\Kopernicus.Parser.dll" "/out:$dir\JiuquanLegacySurface.dll" "$PSScriptRoot\JiuquanLegacySurface.cs"
if ($LASTEXITCODE -ne 0) { throw "Legacy terrain build failed" }
function Get-JiuquanFileDigest {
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
foreach ($filePath in @("$dir\JiuquanNight.dll","$dir\JiuquanVAB.dll","$dir\JiuquanLegacySurface.dll")) {
  Write-Output ("{0}  {1}" -f (Get-JiuquanFileDigest -FilePath $filePath), $filePath)
}
