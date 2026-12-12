#!/bin/bash
# PreToolUse hook (Bash): block history-changing git commands while a protected
# branch (main, dev, develop, release/*) is checked out.
# Second enforcement layer on top of permissions.deny in .claude/settings.json.
# GitHub rulesets remain the real lock. See docs/roles/ops/deployment/git-branching-strategy.md.
# Reading (status, log, diff), git pull, git fetch and git switch stay allowed.

input=$(cat)
branch=$(git -C "${CLAUDE_PROJECT_DIR:-.}" rev-parse --abbrev-ref HEAD 2>/dev/null)

# Parse the command with jq, or python if jq is not installed.
if command -v jq >/dev/null 2>&1; then
  cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
elif command -v python >/dev/null 2>&1 || command -v python3 >/dev/null 2>&1; then
  py=$(command -v python3 || command -v python)
  cmd=$(printf '%s' "$input" | "$py" -I -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))' 2>/dev/null)
else
  cmd="$input"   # no parser: match against the raw JSON (fails closed on protected branches)
fi
[[ -z "$cmd" ]] && exit 0

case "$branch" in
  main|dev|develop|release/*)
    if [[ "$cmd" =~ git[[:space:]]+(commit|merge|rebase|reset|push)([[:space:]]|$) ]]; then
      echo "Blocked: no direct git changes on protected branch '$branch'. Create a work branch first (git switch -c <type>/<ID>-<slug>). See Rule 05." >&2
      exit 2
    fi
    ;;
esac

exit 0
