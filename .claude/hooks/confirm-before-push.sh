#!/bin/bash
# Stop hook: before ending a turn, check whether the current work branch has
# commits not yet on its remote-tracking branch (i.e. the task looks finished
# and ready to push). Never pushes or raises a PR itself — it only blocks the
# stop once per session so the agent must explicitly ask the user to choose:
# push / push + raise PR / leave as is. Silent no-op on main/dev/develop/release/*
# (protected branches are handled by block-protected-branch.sh) and when there
# is no unpushed work.

branch=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
[[ -z "$branch" ]] && exit 0

case "$branch" in
  main|dev|develop|release/*) exit 0 ;;
esac

upstream=$(git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>/dev/null)
if [[ -z "$upstream" ]]; then
  unpushed_count=$(git rev-list --count HEAD 2>/dev/null)
else
  unpushed_count=$(git rev-list --count "$upstream..HEAD" 2>/dev/null)
fi
[[ -z "$unpushed_count" || "$unpushed_count" == "0" ]] && exit 0

state_dir="$(dirname "$0")/../logs/.session-state"
mkdir -p "$state_dir"
session_id=$(jq -r '.session_id // "unknown"' <<< "$(cat)" 2>/dev/null)
marker="$state_dir/push-confirm-$session_id"
[[ -f "$marker" ]] && exit 0
touch "$marker"

echo "Branch '$branch' has $unpushed_count commit(s) not on its remote. Before finishing, ask the user to choose: (1) push, (2) push and raise a PR, or (3) leave as is for now. Do not push or open a PR without that explicit choice." >&2
exit 2
