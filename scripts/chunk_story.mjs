#!/usr/bin/env node
/**
 * Cắt truyện EPUB/ZIP trong storydlc/ thành từng file text sạch để dán vào Google AI Studio.
 * Mặc định: 1 chương / 1 file (--per-chunk 1).
 *
 * Ví dụ:
 *   node scripts/chunk_story.mjs --zip storydlc/phàm.zip --start 1 --count 10 --per-chunk 1
 *   node scripts/chunk_story.mjs --zip storydlc/nghịch.zip --start 1 --count 5 --per-chunk 1
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = { zip: 'storydlc/phàm.zip', start: 1, count: 10, perChunk: 1, out: '' };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--zip' && v) { args.zip = v; i++; }
    else if (k === '--start' && v) { args.start = Math.max(1, Number(v) || 1); i++; }
    else if (k === '--count' && v) { args.count = Math.max(1, Number(v) || 1); i++; }
    else if (k === '--per-chunk' && v) { args.perChunk = Math.max(1, Number(v) || 1); i++; }
    else if (k === '--out' && v) { args.out = v; i++; }
  }
  return args;
}

const args = parseArgs(process.argv);
const absZip = path.resolve(args.zip);
if (!fs.existsSync(absZip)) {
  console.error(`Không tìm thấy file zip: ${absZip}`);
  process.exit(1);
}

const baseName = path.basename(absZip, path.extname(absZip));
const outDir = path.resolve(args.out || path.join('story_pipeline', 'chunks', baseName));
fs.mkdirSync(outDir, { recursive: true });

const end = args.start + args.count - 1;
const psScript = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead('${absZip.replace(/'/g, "''")}')
try {
  $entries = $zip.Entries | Where-Object {
    ($_.FullName -match '\\.(xhtml|html)$') -and ($_.FullName -notmatch '(cover|nav|toc|titlepage)\\.(xhtml|html)$')
  } | Sort-Object {
    if ($_.FullName -match '(\\d+)') { [int]$matches[1] } else { 0 }
  }, FullName
  $sliceEnd = [Math]::Min($entries.Count - 1, ${end - 1})
  for ($idx = ${args.start - 1}; $idx -le $sliceEnd; $idx++) {
    $entry = $entries[$idx]
    if (-not $entry) { continue }
    $chNum = $idx + 1
    $reader = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
    $raw = $reader.ReadToEnd()
    $reader.Close()
    $text = $raw -replace '<script[\\s\\S]*?</script>', '' -replace '<style[\\s\\S]*?</style>', '' -replace '<br\\s*/?>', "\`n" -replace '</(p|h1|h2|h3|div)>', "\`n\`n" -replace '<[^>]+>', ''
    $text = [System.Net.WebUtility]::HtmlDecode($text) -replace "[\\r\\t]+", '' -replace "\\n{3,}", "\`n\`n"
    $outFile = Join-Path '${outDir.replace(/'/g, "''")}' ("ch{0:D4}.txt" -f $chNum)
    [System.IO.File]::WriteAllText($outFile, $text.Trim(), (New-Object System.Text.UTF8Encoding($false)))
    Write-Output "OK:$chNum"
  }
} finally {
  $zip.Dispose()
}
`;

const result = execFileSync('powershell', ['-NoProfile', '-Command', psScript], { encoding: 'utf8' });
const files = result
  .split(/\r?\n/)
  .filter((l) => l.startsWith('OK:'))
  .map((l) => Number(l.slice(3)));

if (args.perChunk > 1 && files.length > 0) {
  const mergedDir = path.join(outDir, `merged_${args.perChunk}`);
  fs.mkdirSync(mergedDir, { recursive: true });
  for (let i = 0; i < files.length; i += args.perChunk) {
    const slice = files.slice(i, i + args.perChunk);
    const first = String(slice[0]).padStart(4, '0');
    const last = String(slice[slice.length - 1]).padStart(4, '0');
    const content = slice
      .map((n) => `===== CHƯƠNG ${n} =====\n` + fs.readFileSync(path.join(outDir, `ch${String(n).padStart(4, '0')}.txt`), 'utf8'))
      .join('\n\n');
    fs.writeFileSync(path.join(mergedDir, `ch${first}_${last}.txt`), content, 'utf8');
  }
  console.log(`Đã xuất ${files.length} chương và gộp theo cụm ${args.perChunk} tại: ${mergedDir}`);
} else {
  console.log(`Đã xuất ${files.length} chương (1 chương/file) tại: ${outDir}`);
}
