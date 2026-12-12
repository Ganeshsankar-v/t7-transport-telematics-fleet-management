#!/bin/bash
# PermissionDenied hook: fires when auto/non-interactive mode denies a tool call outright
# (config deny rule, no prompt shown). Logs it explicitly so it's not just a missing RAN line.

tool=$(jq -r '.tool_name // "unknown"')
detail=$(jq -r '.tool_input.command // .tool_input.file_path // empty')

log_dir="$(dirname "$0")/../logs"
mkdir -p "$log_dir"

printf '%s | DENIED   | %s | %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$tool" "$detail" >> "$log_dir/permissions.log"

exit 0
