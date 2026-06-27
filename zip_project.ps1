$stage = "temp_zip_stage"
if (Test-Path $stage) {
    Remove-Item -Recurse -Force $stage
}
New-Item -ItemType Directory -Path $stage | Out-Null

if (-not (Test-Path "public")) {
    New-Item -ItemType Directory -Path "public" | Out-Null
}

Get-ChildItem -Path . -Exclude "node_modules", "dist", ".git", $stage, "public" | Copy-Item -Destination $stage -Recurse -Force

if (Test-Path "public/idbi-financial-health-platform.zip") {
    Remove-Item -Force "public/idbi-financial-health-platform.zip"
}

Compress-Archive -Path "$stage/*" -DestinationPath "public/idbi-financial-health-platform.zip" -Force

Remove-Item -Recurse -Force $stage
Write-Host "Zipping completed successfully."
