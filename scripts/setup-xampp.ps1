# One-time link: Apache serves the working copy without copying the project.
$fleetProject = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$fleetHtdocs = 'C:\xampp\htdocs'
$fleetLink = Join-Path $fleetHtdocs 'vietfleet'
if (!(Test-Path -LiteralPath $fleetHtdocs)) { throw 'Không tìm thấy thư mục htdocs của XAMPP.' }
if (Test-Path -LiteralPath $fleetLink) {
    $fleetExisting = Get-Item -LiteralPath $fleetLink -Force
    if ($fleetExisting.LinkType -ne 'Junction' -or $fleetExisting.Target -notcontains $fleetProject) {
        throw 'Đường dẫn htdocs\vietfleet đã tồn tại và không trỏ tới dự án này. Không ghi đè.'
    }
} else {
    New-Item -ItemType Junction -Path $fleetLink -Target $fleetProject | Out-Null
}
Write-Host 'Đã kết nối dự án với XAMPP. Bật Apache và MySQL, mở http://localhost/vietfleet/'
