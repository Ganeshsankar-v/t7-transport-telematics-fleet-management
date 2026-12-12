#!/bin/bash
# PreToolUse hook (Edit|Write): block edits to real secret files.
# Second enforcement layer on top of permissions.deny in .claude/settings.json.

file=$(jq -r '.tool_input.file_path // empty')

if [[ "$file" == *.env ]] || [[ "$file" == *.env.* ]] || [[ "$file" == *"/secrets/"* ]]; then
  echo "Blocked: editing real secret files (.env*, secrets/**) is not allowed. Use .env.example with placeholder values instead." >&2
  exit 2
fi

exit 0
