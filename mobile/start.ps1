$ErrorActionPreference = "Stop"

$portableNode = Join-Path $env:LOCALAPPDATA "klyp-tools\node-v22.24.0-win-x64"
$systemNode = Get-Command node -ErrorAction SilentlyContinue
$systemVersion = if ($systemNode) { (& node --version) } else { "" }

if ($systemVersion -match "^v2[2-9]\." -or $systemVersion -match "^v[3-9]\d\.") {
  Write-Host "Node $systemVersion"
} elseif (Test-Path (Join-Path $portableNode "node.exe")) {
  $env:Path = "$portableNode;$env:Path"
  Write-Host "Node systeme trop ancien ($systemVersion). Utilisation de Node portable $(& node --version)."
} else {
  Write-Host "Expo SDK 58 exige Node.js 22.13 ou plus. Version actuelle : $systemVersion"
  Write-Host "Installe Node 22 : https://nodejs.org/"
  exit 1
}

npx expo start @args
