<#
.SYNOPSIS
  POD Base Lock - makes base-owned files read-only for members on a Windows PC (NTFS permissions).

.DESCRIPTION
  Actions (run from an ELEVATED PowerShell by IT / a base admin, except "status"):
    install  Copy this script to C:\ProgramData\PodBaseLock, lock the repo and register the
             scheduled task that re-applies the lock every lock.refreshMinutes (runs as SYSTEM).
    lock     Re-read .pod/base-manifest.json, snapshot the targets and lock them now.
    open     Unlock for -Hours (default lock.updateWindowHours) so the member can pull a base
             update. The scheduled task re-locks automatically when the window ends.
    unlock   Remove the lock (offboarding / uninstall). Add -RemoveTask to delete the task.
    enforce  Used by the scheduled task: re-lock unless an open window is still running.
    status   Show the lock state (no elevation needed).

  Security design:
    - The SYSTEM task runs the copy in C:\ProgramData\PodBaseLock (admin-only), never the repo copy.
    - The SYSTEM task never runs git: a member controls .git/config, and git config can run commands.
    - "enforce" uses the target snapshot taken by an admin at install/lock time, not the live
      manifest, and every target must resolve inside the repo.
    - Precondition: the member is NOT a local Administrator. An administrator can always take
      ownership of files on their own PC.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\base-lock\base-lock.ps1 -Action install -Repo D:\work\acme-app
  powershell -ExecutionPolicy Bypass -File C:\ProgramData\PodBaseLock\base-lock.ps1 -Action open -Repo D:\work\acme-app -Hours 4
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('install', 'lock', 'open', 'unlock', 'enforce', 'status')][string]$Action,
  [Parameter(Mandatory)][string]$Repo,
  [double]$Hours = 0,
  [switch]$RemoveTask
)

$ErrorActionPreference = 'Stop'
$SID_ADMINS = '*S-1-5-32-544'
$SID_SYSTEM = '*S-1-5-18'
$SID_USERS = '*S-1-5-32-545'
$Home_ = Join-Path $env:ProgramData 'PodBaseLock'

$Repo = (Resolve-Path -LiteralPath $Repo).Path.TrimEnd('\')
$RepoId = ([BitConverter]::ToString(
    [Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($Repo.ToLowerInvariant()))
  ) -replace '-', '').Substring(0, 12)
$StateDir = Join-Path $Home_ $RepoId
$TargetsFile = Join-Path $StateDir 'targets.json'
$WindowFile = Join-Path $StateDir 'window.txt'
$LogFile = Join-Path $Home_ 'log.txt'
$TaskName = "PodBaseLock-$RepoId"

function Write-Log([string]$msg) {
  $line = '{0:yyyy-MM-dd HH:mm:ss} [{1}] {2} {3}' -f (Get-Date), $env:USERNAME, $Repo, $msg
  Write-Host $msg
  if (Test-Path $Home_) { Add-Content -LiteralPath $LogFile -Value $line }
}
function Assert-Admin {
  $p = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
  if (-not $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    throw "Run '$Action' from an elevated (Administrator) PowerShell."
  }
}
function Invoke-Icacls([string[]]$argv) {
  $out = & icacls.exe @argv 2>&1
  if ($LASTEXITCODE -ne 0) { throw "icacls $($argv -join ' ') failed: $out" }
}

function Get-Targets {
  # Resolve baseOwned globs from the manifest to concrete files/folders inside the repo.
  $manifestPath = Join-Path $Repo '.pod\base-manifest.json'
  if (-not (Test-Path -LiteralPath $manifestPath)) { throw "Not a POD project: $manifestPath not found." }
  $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  $targets = @()
  foreach ($glob in $manifest.baseOwned) {
    $rel = $glob -replace '/\*\*$', ''
    if ($rel -match '[\*\?]') { Write-Warning "Skipping pattern with wildcards inside the path: $glob"; continue }
    $full = [IO.Path]::GetFullPath((Join-Path $Repo ($rel -replace '/', '\')))
    if (-not $full.StartsWith($Repo + '\', [StringComparison]::OrdinalIgnoreCase)) { throw "Target outside repo: $glob" }
    if (-not (Test-Path -LiteralPath $full)) { continue }
    $kind = if ((Get-Item -LiteralPath $full -Force).PSIsContainer) { 'dir' } else { 'file' }
    $targets += [pscustomobject]@{ path = $full; kind = $kind }
  }
  return , $targets
}
function Save-Targets($targets) {
  New-Item -ItemType Directory -Force -Path $StateDir | Out-Null
  ConvertTo-Json -InputObject @{ repo = $Repo; targets = $targets } -Depth 4 | Set-Content -LiteralPath $TargetsFile
}
function Read-Targets {
  if (-not (Test-Path -LiteralPath $TargetsFile)) { throw "No snapshot for $Repo. Run -Action install first." }
  $snap = Get-Content -LiteralPath $TargetsFile -Raw | ConvertFrom-Json
  foreach ($t in $snap.targets) {
    if (-not ([string]$t.path).StartsWith($Repo + '\', [StringComparison]::OrdinalIgnoreCase)) { throw "Snapshot target outside repo: $($t.path)" }
  }
  return , @($snap.targets)
}
function Get-Parents($targets) {
  # Folders between each target and the repo root (inclusive of root), split into direct parents and ancestors.
  $direct = @{}; $ancestors = @{}
  foreach ($t in $targets) {
    $p = Split-Path -Parent $t.path
    $direct[$p] = $true
    $a = Split-Path -Parent $p
    while ($a -and $a.Length -gt $Repo.Length - 1 -and $a.StartsWith($Repo, [StringComparison]::OrdinalIgnoreCase)) {
      $ancestors[$a] = $true
      $a = Split-Path -Parent $a
    }
  }
  # Each ancestor below the repo root is also a container we stop members from renaming.
  foreach ($k in @($direct.Keys)) { if ($k -ne $Repo) { $ancestors[$k] = $true } }
  $ancestors.Remove($Repo) | Out-Null
  return @{ direct = @($direct.Keys); ancestors = @($ancestors.Keys) }
}

function Lock-Targets($targets) {
  foreach ($t in $targets) {
    if (-not (Test-Path -LiteralPath $t.path)) { continue }
    Invoke-Icacls @($t.path, '/setowner', $SID_ADMINS, '/T', '/C', '/Q')
    if ($t.kind -eq 'dir') {
      Invoke-Icacls @($t.path, '/inheritance:r', '/grant:r', "${SID_ADMINS}:(OI)(CI)F", "${SID_SYSTEM}:(OI)(CI)F", "${SID_USERS}:(OI)(CI)RX", '/Q')
      if (Get-ChildItem -LiteralPath $t.path -Force | Select-Object -First 1) {
        Invoke-Icacls @((Join-Path $t.path '*'), '/reset', '/T', '/C', '/Q')
      }
    } else {
      Invoke-Icacls @($t.path, '/inheritance:r', '/grant:r', "${SID_ADMINS}:F", "${SID_SYSTEM}:F", "${SID_USERS}:RX", '/Q')
    }
  }
  # Stop members deleting/renaming locked items through their (writable) parent folders.
  $parents = Get-Parents $targets
  foreach ($d in $parents.direct) { Invoke-Icacls @($d, '/deny', "${SID_USERS}:(DC)", '/Q') }
  foreach ($d in $parents.ancestors) { Invoke-Icacls @($d, '/deny', "${SID_USERS}:(DE)", '/Q') }
}
function Unlock-Targets($targets) {
  $parents = Get-Parents $targets
  foreach ($d in @($parents.direct + $parents.ancestors | Select-Object -Unique)) {
    if (Test-Path -LiteralPath $d) { Invoke-Icacls @($d, '/remove:d', $SID_USERS, '/Q') }
  }
  foreach ($t in $targets) {
    if (Test-Path -LiteralPath $t.path) { Invoke-Icacls @($t.path, '/reset', '/T', '/C', '/Q') }
  }
}

function Protect-Home {
  New-Item -ItemType Directory -Force -Path $Home_ | Out-Null
  Invoke-Icacls @($Home_, '/inheritance:r', '/grant:r', "${SID_ADMINS}:(OI)(CI)F", "${SID_SYSTEM}:(OI)(CI)F", "${SID_USERS}:(OI)(CI)RX", '/Q')
}
function Register-Task {
  $manifest = Get-Content -LiteralPath (Join-Path $Repo '.pod\base-manifest.json') -Raw | ConvertFrom-Json
  $minutes = [int]($manifest.lock.refreshMinutes); if ($minutes -lt 1) { $minutes = 10 }
  $script = Join-Path $Home_ 'base-lock.ps1'
  $arg = "-NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$script`" -Action enforce -Repo `"$Repo`""
  $act = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arg
  $trig = @(
    (New-ScheduledTaskTrigger -AtStartup),
    (New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Minutes $minutes))
  )
  $princ = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
  Register-ScheduledTask -TaskName $TaskName -Action $act -Trigger $trig -Principal $princ -Force | Out-Null
}

switch ($Action) {
  'install' {
    Assert-Admin
    Protect-Home
    Copy-Item -LiteralPath $PSCommandPath -Destination (Join-Path $Home_ 'base-lock.ps1') -Force
    $targets = Get-Targets; Save-Targets $targets; Lock-Targets $targets
    Register-Task
    if (Test-Path -LiteralPath $WindowFile) { Remove-Item -LiteralPath $WindowFile -Force }
    Write-Log "installed: $($targets.Count) target(s) locked, task $TaskName registered"
  }
  'lock' {
    Assert-Admin
    $targets = Get-Targets; Save-Targets $targets; Lock-Targets $targets
    if (Test-Path -LiteralPath $WindowFile) { Remove-Item -LiteralPath $WindowFile -Force }
    Write-Log "locked: $($targets.Count) target(s)"
  }
  'open' {
    Assert-Admin
    if ($Hours -le 0) {
      $manifest = Get-Content -LiteralPath (Join-Path $Repo '.pod\base-manifest.json') -Raw | ConvertFrom-Json
      $Hours = [double]$manifest.lock.updateWindowHours; if ($Hours -le 0) { $Hours = 24 }
    }
    $until = (Get-Date).AddHours($Hours)
    Unlock-Targets (Read-Targets)
    Set-Content -LiteralPath $WindowFile -Value $until.ToString('o')
    Write-Log "update window OPEN until $until - member may pull the base update now"
  }
  'unlock' {
    Assert-Admin
    Unlock-Targets (Read-Targets)
    if (Test-Path -LiteralPath $WindowFile) { Remove-Item -LiteralPath $WindowFile -Force }
    if ($RemoveTask) {
      Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
      Remove-Item -LiteralPath $StateDir -Recurse -Force
    }
    Write-Log ("unlocked" + $(if ($RemoveTask) { ' and task removed' } else { '' }))
  }
  'enforce' {
    if (Test-Path -LiteralPath $WindowFile) {
      $until = [datetime]::Parse((Get-Content -LiteralPath $WindowFile -Raw).Trim(), $null, 'RoundtripKind')
      if ((Get-Date) -lt $until) { return }
      Remove-Item -LiteralPath $WindowFile -Force
      Lock-Targets (Read-Targets)
      Write-Log 'update window ended - re-locked'
      return
    }
    Lock-Targets (Read-Targets)
  }
  'status' {
    $task = Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    "Repo:     $Repo"
    "Task:     $TaskName - $(if ($task) { $task.State } else { 'NOT REGISTERED' })"
    if (Test-Path -LiteralPath $WindowFile) { "Window:   OPEN until $((Get-Content -LiteralPath $WindowFile -Raw).Trim())" } else { 'Window:   closed (locked)' }
    if (Test-Path -LiteralPath $TargetsFile) {
      foreach ($t in (Get-Content -LiteralPath $TargetsFile -Raw | ConvertFrom-Json).targets) {
        $acl = (& icacls.exe $t.path 2>$null | Select-String 'BUILTIN\\Users' | Select-Object -First 1)
        "  {0,-4} {1}  {2}" -f $t.kind, $t.path.Substring($Repo.Length + 1), ($(if ($acl) { $acl.Line.Trim() } else { '' }))
      }
    } else { 'No snapshot - not installed.' }
  }
}
