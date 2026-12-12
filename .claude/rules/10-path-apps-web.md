---
paths:
  - "apps/web/**"
---

# Path rule — apps/web

Files under `apps/web/` are the React web application.
- Apply the `react-coding-standards` skill (`.claude/skills/react-coding-standards/SKILL.md`) before writing or reviewing any code here.
- Only the Developer (web) changes code here, and only for an assigned `TASK-*`. The Code Reviewer reviews it; other roles read only.
- Screens must match the approved `SCR-*` designs and the application flow. API calls go through `packages/api-client`, generated from the approved OpenAPI contract.
