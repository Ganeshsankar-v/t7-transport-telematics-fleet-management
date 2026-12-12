#!/bin/bash
# PreToolUse hook (Edit|Write): once per session, if the working tree has uncommitted changes
# before the first file edit, ask the user to confirm continuing rather than silently building
# on top of unknown dirty state. Fires once — a marker file (keyed by session_id) skips it after.

input=$(cat)
session_id=$(jq -r '.session_id // "unknown"' <<< "$input")

state_dir="$(dirname "$0")/../logs/.session-state"
mkdir -p "$state_dir"
marker="$state_dir/uncommitted-check-$session_id"

[[ -f "$marker" ]] && exit 0
touch "$marker"

dirty=$(git status --porcelain 2>/dev/null)
[[ -z "$dirty" ]] && exit 0

file_list=$(echo "$dirty" | awk '{print $2}' | sed 's/^/  - /' | head -20)
count=$(echo "$dirty" | wc -l)

reason="There are $count uncommitted file(s) in the working tree before this task starts:
$file_list
Continue working on top of these, or commit/stash first?"

jq -n --arg reason "$reason" '{
  hookSpecificOutput: {
    hookEventName: "PreToolUse",
    permissionDecision: "ask",
    permissionDecisionReason: $reason
  }
}'
exit 0
