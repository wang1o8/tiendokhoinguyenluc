<#
  Trợ lý tự lưu Story Pack từ Google AI Studio Web kèm BẢNG TIẾN TRÌNH GHIM ĐẦU MÀN HÌNH.
  - Tự nhận diện JSON có `pack_id` + `events` khi bạn bấm Copy trong AI Studio
  - Tự phân loại đúng thư mục public/story/packs/paths/<path_id>/<pack_id>.json
  - Tự thêm vào public/story/manifest.json
  - KHÔNG đụng tới Clipboard nếu không truyền -PathId

  Chạy:
    powershell -NoProfile -ExecutionPolicy Bypass -File d:\idle\scripts\watch_aistudio_clipboard.ps1
#>
param(
  [string]$PathId = '',
  [ValidatePattern('^ch[0-9]{4}_[0-9]{4}$')][string]$Chunk,
  [switch]$NoOpenExplorer
)

$ErrorActionPreference = 'SilentlyContinue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$manifestPath = Join-Path $root 'public\story\manifest.json'

$PATH_ORDER = @('phap_tu','the_tu','kiem_tu','ma_tu','co_tu','quy_tu','dan_phu_tu','ngu_thu_tu')
$PATH_META = @{
  phap_tu    = @{ novel = 'Phàm Nhân Tu Tiên';    gauge = 'linh_luc_loan'; totalCh = 2451; tone = 'Điềm tĩnh, cẩn trọng, ẩn nhẫn.' }
  the_tu     = @{ novel = 'Bách Luyện Thành Thần'; gauge = 'huyet_sat';     totalCh = 3901; tone = 'Mạnh mẽ, chịu đòn rèn gân cốt.' }
  kiem_tu    = @{ novel = 'Kiếm Lai';              gauge = 'kiem_tam_ton';  totalCh = 1235; tone = 'Sâu lắng, trọng lễ nghĩa, kiếm ý.' }
  ma_tu      = @{ novel = 'Cầu Ma';                gauge = 'sat_y';         totalCh = 1479; tone = 'Cô độc, bi tráng, hoang dã.' }
  co_tu      = @{ novel = 'Cổ Chân Nhân';          gauge = 'co_hunger';     totalCh = 3808; tone = 'Lạnh lùng, thực lợi, nuôi cổ.' }
  quy_tu     = @{ novel = 'Tiên Nghịch';           gauge = 'am_khi';        totalCh = 2038; tone = 'Lạnh lẽo, nghịch thiên, nhân quả.' }
  dan_phu_tu = @{ novel = 'Nhất Niệm Vĩnh Hằng';   gauge = 'dan_doc';       totalCh = 1314; tone = 'Hóm hỉnh cổ phong, quý mạng.' }
  ngu_thu_tu = @{ novel = 'Sủng Mị';               gauge = 'thu_hon_loan';  totalCh = 180;  tone = 'Hoang dã, khế ước Hồn Sủng.' }
}

$recentLogs = New-Object System.Collections.Generic.List[string]
$lastHash = ''

function Get-TextHash([string]$s) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($s)
  return ([System.BitConverter]::ToString($sha.ComputeHash($bytes))).Replace('-', '')
}

function Register-Manifest([string]$pubUrl) {
  $manifest = @{ version = '1.0.0'; packs = @() }
  if (Test-Path $manifestPath) {
    $raw = [System.IO.File]::ReadAllText($manifestPath, [System.Text.Encoding]::UTF8)
    $parsed = $raw | ConvertFrom-Json
    if ($parsed -and $parsed.packs) {
      $manifest.version = if ($parsed.version) { $parsed.version } else { '1.0.0' }
      $manifest.packs = @($parsed.packs)
    }
  }
  if ($manifest.packs -notcontains $pubUrl) {
    $manifest.packs += $pubUrl
    $jsonOut = $manifest | ConvertTo-Json -Depth 5
    [System.IO.File]::WriteAllText($manifestPath, $jsonOut + "`n", (New-Object System.Text.UTF8Encoding($false)))
  }
}

function Render-Dashboard {
  Clear-Host
  Write-Host '================ TIẾN ĐỘ STORY PACKS (AI STUDIO) ================' -ForegroundColor Cyan
  $totalEventsAll = 0
  $totalFilesAll = 0
  $barWidth = 18

  foreach ($p in $PATH_ORDER) {
    $m = $PATH_META[$p]
    $dir = Join-Path $root "public\story\packs\paths\$p"
    $maxCh = 0
    $files = @()
    $evCount = 0
    if (Test-Path $dir) {
      $files = @(Get-ChildItem $dir -Filter '*.json')
      foreach ($f in $files) {
        if ($f.Name -match 'ch\d+_(\d+)') {
          $endCh = [int]$Matches[1]
          if ($endCh -gt $maxCh) { $maxCh = $endCh }
        }
        try {
          $j = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
          if ($j.events) { $evCount += @($j.events).Count }
        } catch {}
      }
    }
    if ($maxCh -gt $m.totalCh) { $maxCh = $m.totalCh }
    $totalEventsAll += $evCount
    $totalFilesAll += $files.Count
    $pct = if ($m.totalCh -gt 0) { [Math]::Min(100, [Math]::Round(($maxCh / $m.totalCh) * 100)) } else { 0 }
    $filled = [Math]::Round(($pct / 100) * $barWidth)
    $bar = ('█' * $filled) + ('░' * ($barWidth - $filled))
    $label = $p.PadRight(11)
    $chInfo = ("{0,4}/{1,-4}" -f $maxCh, $m.totalCh)
    $color = if ($pct -ge 100) { 'Green' } elseif ($pct -ge 40) { 'Yellow' } else { 'Gray' }
    Write-Host ("  $label [$bar] {0,3}% | ch $chInfo | {1,2} file | {2,4} ev" -f $pct, $files.Count, $evCount) -ForegroundColor $color
  }

  Write-Host '-----------------------------------------------------------------' -ForegroundColor DarkGray
  Write-Host ("  TỔNG: {0} file pack | {1} sự kiện | Ctrl+C để dừng" -f $totalFilesAll, $totalEventsAll) -ForegroundColor White
  Write-Host '=================================================================' -ForegroundColor Cyan

  if ($recentLogs.Count -gt 0) {
    Write-Host ''
    Write-Host 'Nhật ký gần đây:' -ForegroundColor DarkCyan
    foreach ($line in $recentLogs) {
      Write-Host "  $line" -ForegroundColor Yellow
    }
  } else {
    Write-Host ''
    Write-Host 'Đang chờ bạn bấm COPY trên JSON kết quả trong Google AI Studio...' -ForegroundColor DarkGray
  }
}

function Add-Log([string]$msg) {
  $recentLogs.Add($msg)
  while ($recentLogs.Count -gt 10) { $recentLogs.RemoveAt(0) }
}

function Load-NextPrompt([string]$routeId) {
  if (-not $routeId -or -not $PATH_META.ContainsKey($routeId)) { return }
  $meta = $PATH_META[$routeId]
  $chunkDir = Join-Path $root "story_pipeline\chunks\$routeId"
  $packDir = Join-Path $root "public\story\packs\paths\$routeId"
  if (-not (Test-Path $chunkDir)) { return }
  $next = Get-ChildItem $chunkDir -Filter '*.txt' | Sort-Object Name | Where-Object {
    $ch = [System.IO.Path]::GetFileNameWithoutExtension($_.Name)
    if ($Chunk) { return $ch -eq $Chunk }
    -not (Test-Path (Join-Path $packDir "pham_${routeId}_${ch}.json"))
  } | Select-Object -First 1
  if (-not $next) { Add-Log "Đã hoàn thành toàn bộ chunk của $routeId!"; return }
  $chRange = [System.IO.Path]::GetFileNameWithoutExtension($next.Name)
  $packId = "$($routeId)_$chRange"
  $job = Join-Path $root "story_pipeline\v2\jobs\$packId.md"
  if (!(Test-Path $job)) { Add-Log "Thiếu job $packId"; return }
  $prompt = Get-Content -LiteralPath $job -Raw -Encoding UTF8
  Set-Clipboard -Value $prompt
  $script:lastHash = Get-TextHash $prompt.Trim()
  Add-Log "Đã copy prompt kế tiếp: $packId"
  if (-not $NoOpenExplorer) {
    Start-Process explorer.exe -ArgumentList "/select,`"$($next.FullName)`""
  }
}

if ($PathId) { Load-NextPrompt $PathId }
Render-Dashboard

while ($true) {
  Start-Sleep -Milliseconds 500
  $clip = Get-Clipboard -Raw
  if ([string]::IsNullOrWhiteSpace($clip)) { continue }
  $trimmed = $clip.Trim()

  if ($trimmed -match '^```(?:json)?\s*([\s\S]*?)\s*```$') {
    $trimmed = $Matches[1].Trim()
  }
  if (-not ($trimmed.StartsWith('{') -and $trimmed.EndsWith('}'))) { continue }

  $hash = Get-TextHash $trimmed
  if ($hash -eq $lastHash) { continue }

  $obj = $null
  try { $obj = $trimmed | ConvertFrom-Json } catch { continue }
  if (($obj.version -eq 2 -and $obj.pack_id -and $obj.events) -or
      ($obj.kind -in @('analysis','review','backgrounds','talents','endings','draft') -and
      ($obj.entries -or $obj.segments -or $obj.events -or $obj.target))) {
    $folder = Join-Path $root 'story_pipeline\inbox'
    [System.IO.Directory]::CreateDirectory($folder) | Out-Null
    $name = ("$($obj.kind)_$($obj.pack_id)$($obj.path_id)" -replace '[^a-zA-Z0-9_]','_')
    $file = Join-Path $folder "$(Get-Date -Format yyyyMMdd_HHmmss_fff)_$name.json"
    [System.IO.File]::WriteAllText($file, $trimmed, [Text.UTF8Encoding]::new($false))
    $script:lastHash = $hash
    Add-Log "V2 chờ duyệt: $file"
    continue
  }
  if ($obj.version -or $obj.kind -or $obj.path_id) { continue }
  if (-not $obj -or -not $obj.pack_id -or -not $obj.events) { continue }

  $lastHash = $hash
  $packId = ($obj.pack_id -replace '[^a-zA-Z0-9_\-]', '_')

  $targetSub = if ($PathId) { "paths\$PathId" } else { 'world' }
  if (-not $PathId) {
    foreach ($p in $PATH_ORDER) {
      if ($packId -match "(^|_)$p($|_)") { $targetSub = "paths\$p"; break }
    }
  }

  $outDir = Join-Path $root "public\story\packs\$targetSub"
  New-Item -ItemType Directory -Path $outDir -Force | Out-Null
  $outFile = Join-Path $outDir "$packId.json"
  $pubUrl = "/story/packs/$($targetSub.Replace('\', '/'))/$packId.json"

  [System.IO.File]::WriteAllText($outFile, $trimmed + "`n", (New-Object System.Text.UTF8Encoding($false)))
  Register-Manifest $pubUrl

  [console]::Beep(880, 120)
  $evCount = @($obj.events).Count
  Add-Log "[$(Get-Date -Format 'HH:mm:ss')] ✓ $packId.json ($evCount sự kiện)"
  if ($PathId) { Load-NextPrompt $PathId }
  Render-Dashboard
}
