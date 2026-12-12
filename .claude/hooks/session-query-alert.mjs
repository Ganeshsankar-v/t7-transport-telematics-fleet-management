// SessionStart hook (WS28): alerts the person, at session start, to the queries in
// docs/governance/QUERIES.md. Pending = Status "Open". Approved = "Answered" or "Closed".
// Shows counts by addressee and a short list of the newest rows. Alert only: never blocks,
// always exits 0, prints nothing when QUERIES.md is missing or has no matching rows.
// On Windows it also opens an always-on-top window with the details laid out as tiles and
// tables, because the VS Code extension does not display a SessionStart systemMessage.
// Set POD_QUERY_POPUP=0 to turn the window off.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readStdin, parseInput, projectDir, tableRows, projectInitState } from './lib/hook-io.mjs';

const MAX_PENDING = 10;
const MAX_APPROVED = 5;
const TEXT_LEN = 100;
const POPUP_TEXT_LEN = 200;

const strip = (v, prefix) => String(v || '').replace(new RegExp(`^${prefix}\\s+`, 'i'), '').trim() || '?';
const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
};
const short = (s) => clip(s, TEXT_LEN);
const num = (id) => Number(String(id).replace(/\D/g, '')) || 0;
const isBlocking = (b) => /^yes\b/i.test(String(b || '').trim());

function buildAlert(markdown) {
  const rows = tableRows(markdown, /^Q-\d+$/).map((c) => ({
    id: c[0],
    to: strip(c[3], 'To'),
    type: c[4] || '',
    question: c[6] || '',
    blocking: isBlocking(c[7]),
    status: String(c[8] || '').trim(),
  }));

  const pending = rows.filter((r) => /^open$/i.test(r.status));
  const approved = rows.filter((r) => /^(answered|closed)$/i.test(r.status));
  if (!pending.length && !approved.length) return null;

  const byTo = {};
  // A row addressed to several roles ("SA, PM", "SA (+ BA, PM)") counts once for each role.
  for (const r of pending) {
    const roles = new Set(r.to.split(/[,+()&/]|\band\b/i).map((s) => s.trim()).filter(Boolean));
    for (const role of roles) byTo[role] = (byTo[role] || 0) + 1;
  }
  const toLine = Object.entries(byTo)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k} ${v}`)
    .join(' · ');
  const answered = approved.filter((r) => /^answered$/i.test(r.status)).length;
  const closed = approved.length - answered;
  const blocking = pending.filter((r) => r.blocking).length;

  pending.sort((a, b) => Number(b.blocking) - Number(a.blocking) || num(b.id) - num(a.id));
  approved.sort((a, b) => num(b.id) - num(a.id));

  const lines = [`Queries — ${pending.length} pending, ${approved.length} approved (docs/governance/QUERIES.md)`];
  if (pending.length) lines.push(`Pending by addressee (a multi-role row counts for each role): ${toLine}`);
  if (approved.length) lines.push(`Approved: Answered ${answered} · Closed ${closed}`);

  if (pending.length) {
    lines.push(`Pending (blocking first, newest ${Math.min(MAX_PENDING, pending.length)}):`);
    for (const r of pending.slice(0, MAX_PENDING)) {
      lines.push(`  ${r.id} To ${r.to} [${r.type || 'n/a'}${r.blocking ? ', blocking' : ''}] — ${short(r.question)}`);
    }
    if (pending.length > MAX_PENDING) lines.push(`  +${pending.length - MAX_PENDING} more pending`);
  }
  if (approved.length) {
    lines.push(`Approved (newest ${Math.min(MAX_APPROVED, approved.length)}):`);
    for (const r of approved.slice(0, MAX_APPROVED)) {
      lines.push(`  ${r.id} To ${r.to} [${r.status}] — ${short(r.question)}`);
    }
    if (approved.length > MAX_APPROVED) lines.push(`  +${approved.length - MAX_APPROVED} more approved`);
  }

  // The window lists every pending and approved row (its tables scroll), with longer text.
  const popup = {
    title: `POD queries: ${pending.length} pending, ${approved.length} approved`,
    pending: pending.length,
    blocking,
    approved: approved.length,
    answered,
    closed,
    byRole: toLine || 'none',
    pendingRows: pending.map((r) => ({
      id: r.id,
      to: r.to,
      type: r.type || 'n/a',
      blocking: r.blocking ? 'Yes' : '',
      question: clip(r.question, POPUP_TEXT_LEN),
    })),
    approvedRows: approved.map((r) => ({ id: r.id, to: r.to, status: r.status, question: clip(r.question, POPUP_TEXT_LEN) })),
  };
  return { text: lines.join('\n'), popup };
}

// Always-on-top window (Windows Forms through Windows PowerShell), in the bottom-right corner
// over VS Code. Not a toast, so Focus mode and "notifications off" don't hide it, and it opens at
// every session start. Layout: count tiles, pending by role, a pending table (blocking rows
// highlighted), an approved table, and a footer with the source, a countdown and Close. It closes
// after POPUP_SECONDS unless the person clicks a row.
// A child of the hook is killed when the hook exits (it runs inside a job object), so the window is
// started through WMI (Win32_Process.Create), which puts it outside the job. The data goes in as a
// JSON temp file (the window deletes it after reading); only its base64 path is in the command line,
// so query text can't break the script. The launcher takes about a second, capped by LAUNCH_TIMEOUT_MS.
const POPUP_SECONDS = 60;
const LAUNCH_TIMEOUT_MS = 8000;
const POPUP_PS = String.raw`
$ErrorActionPreference = 'Stop'
$p = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('__DATA__'))
$d = [IO.File]::ReadAllText($p, [Text.Encoding]::UTF8) | ConvertFrom-Json
Remove-Item -LiteralPath $p -ErrorAction SilentlyContinue
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$font = New-Object Drawing.Font('Segoe UI', 9)
$bold = New-Object Drawing.Font('Segoe UI', 10, [Drawing.FontStyle]::Bold)
$state = @{ left = __SECONDS__ }

$f = New-Object Windows.Forms.Form
$f.Text = $d.title
$f.TopMost = $true
$f.Font = $font
$f.StartPosition = 'Manual'
$f.MinimumSize = New-Object Drawing.Size(640, 420)
$wa = [Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$f.Size = New-Object Drawing.Size([Math]::Min(980, $wa.Width - 32), [Math]::Min(620, $wa.Height - 32))
$f.Location = New-Object Drawing.Point(($wa.Right - $f.Width - 16), ($wa.Bottom - $f.Height - 16))

$layout = New-Object Windows.Forms.TableLayoutPanel
$layout.Dock = 'Fill'
$layout.ColumnCount = 1
$layout.Padding = New-Object Windows.Forms.Padding(10)
foreach ($rs in @(@('Absolute', 50), @('Absolute', 30), @('Percent', 62), @('Percent', 38), @('Absolute', 42))) {
  [void]$layout.RowStyles.Add((New-Object Windows.Forms.RowStyle([Windows.Forms.SizeType]$rs[0], [single]$rs[1])))
}
$layout.RowCount = 5

function Tile($text, $color, $width) {
  $l = New-Object Windows.Forms.Label
  $l.Text = $text
  $l.AutoSize = $false
  $l.Size = New-Object Drawing.Size($width, 40)
  $l.TextAlign = 'MiddleCenter'
  $l.Font = $bold
  $l.ForeColor = [Drawing.Color]::White
  $l.BackColor = [Drawing.ColorTranslator]::FromHtml($color)
  $l.Margin = New-Object Windows.Forms.Padding(0, 0, 10, 0)
  return $l
}
$tiles = New-Object Windows.Forms.FlowLayoutPanel
$tiles.Dock = 'Fill'
$tiles.WrapContents = $false
$tiles.Controls.Add((Tile ('Pending   ' + $d.pending) '#B45309' 170))
$tiles.Controls.Add((Tile ('Blocking   ' + $d.blocking) '#B91C1C' 170))
$tiles.Controls.Add((Tile ('Approved   ' + $d.approved + '   (Answered ' + $d.answered + ' / Closed ' + $d.closed + ')') '#15803D' 340))
$layout.Controls.Add($tiles, 0, 0)

$roles = New-Object Windows.Forms.Label
$roles.Dock = 'Fill'
$roles.TextAlign = 'MiddleLeft'
$roles.Text = 'Pending by role:   ' + $d.byRole + '   (a query sent to several roles counts for each)'
$layout.Controls.Add($roles, 0, 1)

$grids = @()
function Grid($title, $cols, $rows) {
  $g = New-Object Windows.Forms.GroupBox
  $g.Text = $title
  $g.Dock = 'Fill'
  $g.Font = $bold
  $v = New-Object Windows.Forms.DataGridView
  $v.Dock = 'Fill'
  $v.Font = $font
  $v.ReadOnly = $true
  $v.AllowUserToAddRows = $false
  $v.AllowUserToDeleteRows = $false
  $v.AllowUserToResizeRows = $false
  $v.RowHeadersVisible = $false
  $v.SelectionMode = 'FullRowSelect'
  $v.MultiSelect = $false
  $v.BackgroundColor = [Drawing.Color]::White
  $v.BorderStyle = 'None'
  $v.AutoSizeColumnsMode = 'Fill'
  $v.AutoSizeRowsMode = 'AllCells'
  $v.ColumnHeadersDefaultCellStyle.Font = New-Object Drawing.Font('Segoe UI', 9, [Drawing.FontStyle]::Bold)
  $v.AlternatingRowsDefaultCellStyle.BackColor = [Drawing.Color]::FromArgb(246, 247, 249)
  foreach ($c in $cols) {
    $i = $v.Columns.Add($c[0], $c[0])
    $v.Columns[$i].FillWeight = $c[1]
    if ($c[0] -eq 'Question' -or $c[0] -eq 'To') { $v.Columns[$i].DefaultCellStyle.WrapMode = 'True' }
  }
  foreach ($r in @($rows)) {
    if ($null -eq $r) { continue }
    $vals = @(foreach ($c in $cols) { [string]$r.($c[2]) })
    $i = $v.Rows.Add([object[]]$vals)
    if ($r.blocking -eq 'Yes') { $v.Rows[$i].DefaultCellStyle.BackColor = [Drawing.Color]::FromArgb(254, 226, 226) }
  }
  $v.Add_CellClick({ $timer.Stop(); $footer.Text = 'Source: docs/governance/QUERIES.md   ·   Auto-close is off. Close this window when you are done.' })
  $g.Controls.Add($v)
  $script:grids += $v
  return $g
}
$layout.Controls.Add((Grid ('Pending queries (' + $d.pending + ') - blocking first, then newest') @(@('ID', 8, 'id'), @('To', 12, 'to'), @('Type', 13, 'type'), @('Blocking', 8, 'blocking'), @('Question', 59, 'question')) $d.pendingRows), 0, 2)
$layout.Controls.Add((Grid ('Approved queries (' + $d.approved + ') - newest first') @(@('ID', 8, 'id'), @('To', 12, 'to'), @('Status', 10, 'status'), @('Question', 70, 'question')) $d.approvedRows), 0, 3)

$bar = New-Object Windows.Forms.Panel
$bar.Dock = 'Fill'
$footer = New-Object Windows.Forms.Label
$footer.Dock = 'Fill'
$footer.TextAlign = 'MiddleLeft'
$btn = New-Object Windows.Forms.Button
$btn.Text = 'Close'
$btn.Width = 110
$btn.Dock = 'Right'
$btn.Add_Click({ $f.Close() })
$bar.Controls.Add($footer)
$bar.Controls.Add($btn)
$layout.Controls.Add($bar, 0, 4)
$f.Controls.Add($layout)

function Countdown { $footer.Text = 'Source: docs/governance/QUERIES.md   ·   Closes in ' + $state.left + ' s - click a row to keep it open' }
$timer = New-Object Windows.Forms.Timer
$timer.Interval = 1000
$timer.Add_Tick({ $state.left--; if ($state.left -le 0) { $timer.Stop(); $f.Close() } else { Countdown } })
Countdown
$f.Add_Shown({ foreach ($v in $grids) { $v.ClearSelection() }; $btn.Focus(); $f.Activate(); $timer.Start() })
[void]$f.ShowDialog()
`;

const LAUNCHER_PS =
  "$ErrorActionPreference = 'Stop'; " +
  'Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $env:POD_POPUP_CMD } | Out-Null';

const utf16b64 = (s) => Buffer.from(s, 'utf16le').toString('base64');
const utf8b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

function showPopup(popup) {
  if (process.platform !== 'win32' || process.env.POD_QUERY_POPUP === '0') return;
  try {
    const dataFile = path.join(os.tmpdir(), `pod-queries-${process.pid}-${Date.now()}.json`);
    fs.writeFileSync(dataFile, JSON.stringify(popup), 'utf8');
    const script = POPUP_PS.replace('__DATA__', () => utf8b64(dataFile)).replace('__SECONDS__', String(POPUP_SECONDS));
    const cmd = `powershell.exe -NoProfile -NonInteractive -STA -WindowStyle Hidden -EncodedCommand ${utf16b64(script)}`;
    spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', utf16b64(LAUNCHER_PS)], {
      stdio: 'ignore',
      windowsHide: true,
      timeout: LAUNCH_TIMEOUT_MS,
      env: { ...process.env, POD_POPUP_CMD: cmd },
    });
  } catch {
    // no PowerShell, WMI or Windows Forms — the chat alert still goes out
  }
}

function main() {
  try {
    const input = parseInput(readStdin()) || {};
    const root = projectDir(input);
    // WS39: in a clone of POD-Base or a not-yet-initialized project the queries are POD-Base's own.
    const state = projectInitState(root);
    if (state === 'clone' || state === 'uninitialized') {
      const text = 'Queries hidden — QUERIES.md still holds POD-Base records. Run base-sync init first (see the project-init notice).';
      process.stdout.write(JSON.stringify({ systemMessage: text }));
      return;
    }
    const file = path.join(root, 'docs', 'governance', 'QUERIES.md');
    let markdown;
    try {
      markdown = fs.readFileSync(file, 'utf8');
    } catch {
      return;
    }
    const alert = buildAlert(markdown);
    if (!alert) return;
    showPopup(alert.popup);
    process.stdout.write(
      JSON.stringify({
        systemMessage: alert.text,
        hookSpecificOutput: {
          hookEventName: 'SessionStart',
          additionalContext:
            `${alert.text}\n\nOnce the person's role is known, point out the pending queries addressed to that role.`,
        },
      }),
    );
  } catch {
    // alert only — never fail the session start
  }
}

main();
process.exit(0);
