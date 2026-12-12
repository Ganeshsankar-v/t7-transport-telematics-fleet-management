---
paths:
  - "apps/api/**"
---

# Path rule — apps/api

Files under `apps/api/` are the NestJS API.
- Apply the `nestjs-coding-standards` skill (`.claude/skills/nestjs-coding-standards/SKILL.md`) before writing or reviewing any code here.
- Only the Developer (API) changes code here, and only for an assigned `TASK-*`. The Code Reviewer reviews it; other roles read only.
- Endpoints, DTOs and response shapes must match `docs/roles/sa/architecture/openapi.yaml` exactly. Schema changes ship as migrations, matching `docs/roles/sa/architecture/database-design.md`.
