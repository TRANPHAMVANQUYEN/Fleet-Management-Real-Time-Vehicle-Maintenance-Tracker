$project_path = $PSScriptRoot
$php_path = 'C:\xampp\php\php.exe'
if (!(Test-Path -LiteralPath $php_path)) {
    throw 'Không tìm thấy PHP XAMPP. Hãy sửa đường dẫn PHP trong start.ps1.'
}
Write-Host 'Mở http://127.0.0.1:8000/fontend/ trong trình duyệt. Nhấn Ctrl+C để dừng.'
$fleet_temp = Join-Path $project_path 'tmp'
New-Item -ItemType Directory -Force -Path $fleet_temp | Out-Null
& $php_path -d "sys_temp_dir=$fleet_temp" -d 'post_max_size=48M' -d 'memory_limit=256M' -d 'display_errors=0' -d 'log_errors=1' -S 127.0.0.1:8000 -t $project_path
