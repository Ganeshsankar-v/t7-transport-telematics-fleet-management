# Decisions Log

> The BA records business and project decisions (`DEC-###`). The SA records technical decisions as ADRs in `docs/architecture/adr/ADR-###-title.md` and lists them here too.

| ID | Date | Decision | Options considered | Rationale | Decided by | Affects |
|---|---|---|---|---|---|---|

## Base-setup decisions to confirm per project (from the implementation plan)

| # | Decision | Default in this base | Confirmed value |
|---|---|---|---|
| 1 | IDE or command line | Both — CLI is the standard, an IDE is optional | |
| 2 | Which IDE | VS Code for web + API, Android Studio for KMP | |
| 3 | Task tracker | `docs/sprint/TASK_BOARD.md` (mirrored to the tracker if one is chosen) | |
| 4 | Where documents live | `docs/` in this repo, versioned with the code | |
| 5 | Docker | Yes, for local parity and container scanning | |
