# ai/ — where the AI layer lives

The implementation plan places skills and rules under `ai/`. Claude Code loads them only from `.claude/`, so in this base:

| Plan location | Actual location | Why |
|---|---|---|
| `ai/skills/` | `.claude/skills/` | Claude Code discovers project skills only there |
| `ai/rules/` | `.claude/rules/` (+ `CLAUDE.md`) | Loaded automatically into every session; path-scoped rules load on matching files |
| `ai/workflows/` | `ai/workflows/` | Human-readable process docs |
| `ai/prompts/` | `ai/prompts/` | Reusable prompt snippets: [PROMPTS.md](prompts/PROMPTS.md) |

The design of the base setup itself is in [base-setup-hld.md](base-setup-hld.md).

Keep each in one place only. Do not copy skills or rules into `ai/` — two copies drift apart.
