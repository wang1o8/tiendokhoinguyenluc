#!/usr/bin/env node
/**
 * Cắt toàn bộ 8 bộ truyện trong storydlc/ thành các "hồi lớn" (mặc định 10 chương / 1 file .txt).
 * Không tạo file lẻ thừa, ghi trực tiếp vào story_pipeline/chunks/<path_id>/ch0001_0010.txt ...
 *
 * Chạy:
 *   node scripts/chunk_all_dlc.mjs --per-chunk 10
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const MAP = [
  { file: 'pháp tu.zip', id: 'phap_tu' },
  { file: 'thể tu.zip', id: 'the_tu' },
  { file: 'kiếm tu.zip', id: 'kiem_tu' },
  { file: 'ma tu.zip', id: 'ma_tu' },
  { file: 'cổ tu.zip', id: 'co_tu' },
  { file: 'quỷ  tu.zip', id: 'quy_tu' },
  { file: 'đan pháp tu.zip', id: 'dan_phu_tu' },
  { file: 'ngự thú tu.zip', id: 'ngu_thu_tu' },
];

const argIdx = process.argv.indexOf('--per-chunk');
const perChunk = argIdx !== -1 ? Math.max(1, Number(process.argv[argIdx + 1]) || 10) : 10;

// Clean old test chunks
const baseOut = path.resolve('story_pipeline', 'chunks');
fs.mkdirSync(baseOut, { recursive: true });

for (const item of MAP) {
  const absZip = path.resolve('storydlc', item.file);
  if (!fs.existsSync(absZip)) {
    console.warn(`⚠ Không tìm thấy: ${item.file}`);
    continue;
  }
  const outDir = path.join(baseOut, item.id);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const psScript = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.IO.Compression.FileSystem
$perChunk = ${perChunk}
$outDir = '${outDir.replace(/'/g, "''")}'
$zip = [System.IO.Compression.ZipFile]::OpenRead('${absZip.replace(/'/g, "''")}')
try {
  $entries = $zip.Entries | Where-Object {
    ($_.FullName -match '\\.(xhtml|html)$') -and ($_.FullName -notmatch '(cover|nav|toc|titlepage)\\.(xhtml|html)$')
  } | Sort-Object {
    $dir = 0
    if ($_.FullName -match '^(\\d+)/') { $dir = [int]$matches[1] }
    $dir
  }, {
    $num = 0
    $base = [System.IO.Path]::GetFileNameWithoutExtension($_.FullName)
    if ($base -match '(\\d+)') { $num = [int]$matches[1] }
    $num
  }, FullName

  $total = $entries.Count
  $chunks = 0
  for ($i = 0; $i -lt $total; $i += $perChunk) {
    $endIdx = [Math]::Min($total - 1, $i + $perChunk - 1)
    $sb = New-Object System.Text.StringBuilder
    for ($j = $i; $j -le $endIdx; $j++) {
      $entry = $entries[$j]
      $chNum = $j + 1
      $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
      $raw = $reader.ReadToEnd()
      $reader.Close()
      $text = $raw -replace '<script[\\s\\S]*?</script>', '' -replace '<style[\\s\\S]*?</style>', '' -replace '<br\\s*/?>', "\`n" -replace '</(p|h1|h2|h3|div)>', "\`n\`n" -replace '<[^>]+>', ''
      $text = [System.Net.WebUtility]::HtmlDecode($text) -replace "[\\r\\t]+", '' -replace "\\n{3,}", "\`n\`n"
      [void]$sb.AppendLine(("===== CHƯƠNG {0} =====" -f $chNum))
      [void]$sb.AppendLine($text.Trim())
      [void]$sb.AppendLine("")
    }
    $first = ('{0:D4}' -f ($i + 1))
    $last = ('{0:D4}' -f ($endIdx + 1))
    $outFile = Join-Path $outDir ("ch{0}_{1}.txt" -f $first, $last)
    [System.IO.File]::WriteAllText($outFile, $sb.ToString().Trim(), (New-Object System.Text.UTF8Encoding($false)))
    $chunks++
  }
  Write-Output "DONE|$total|$chunks"
} finally {
  $zip.Dispose()
}
`;

  const out = execFileSync('powershell', ['-NoProfile', '-Command', psScript], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 10,
  }).trim();
  const line = out.split(/\r?\n/).find((l) => l.startsWith('DONE|')) ?? '';
  const [, total, chunks] = line.split('|');
  console.log(`✓ ${item.id} (${item.file}): ${total} chương -> ${chunks} file gộp (${perChunk} chương/file)`);
}
