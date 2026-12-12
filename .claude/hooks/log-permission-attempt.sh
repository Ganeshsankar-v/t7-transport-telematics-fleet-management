#!/bin/bash
# PreToolUse hook (Bash|Edit|Write): log every attempted call before the permission check runs.
# Writes an "ATTEMPT" line. log-permission-result.sh (PostToolUse) writes "RAN" for the same
# call if it actually executed. Any ATTEMPT with no matching RAN was asked-and-declined or denied.

tool=$(jq -r '.tool_name // "unknown"')
detail=$(jq -r '.tool_input.command // .tool_input.file_path // empty')

log_dir="$(dirname "$0")/../logs"
mkdir -p "$log_dir"

printf '%s | ATTEMPT | %s | %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$tool" "$detail" >> "$log_dir/permissions.log"

exit 0
