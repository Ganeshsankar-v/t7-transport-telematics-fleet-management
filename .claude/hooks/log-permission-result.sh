#!/bin/bash
# PostToolUse hook (Bash|Edit|Write): log every call that actually ran (i.e. was allowed,
# whether by config or by the user answering an "ask" prompt with Allow).
# Pairs with log-permission-attempt.sh — see that file for how a deny/decline is inferred.

tool=$(jq -r '.tool_name // "unknown"')
detail=$(jq -r '.tool_input.command // .tool_input.file_path // empty')

log_dir="$(dirname "$0")/../logs"
mkdir -p "$log_dir"

printf '%s | RAN      | %s | %s\n' "$(date -u +'%Y-%m-%dT%H:%M:%SZ')" "$tool" "$detail" >> "$log_dir/permissions.log"

exit 0
