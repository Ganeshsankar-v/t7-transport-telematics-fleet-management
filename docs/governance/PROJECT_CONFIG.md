# Project Configuration

> Single source of truth for project-level mode switches. Set at **Web Sign-off** (`project-initialization`); changing a value afterwards is a governance decision — record it in `APPROVALS_LOG.md` (and `DECISIONS_LOG.md`) with a reason, because it changes how approvals and reviews work.
>
> Every rule and skill that depends on a mode reads it from **this file**. Do not duplicate the value elsewhere; point here.

## Config

```yaml
delivery_mode: team   # team | solo
```

## What each mode means

| Mode | Who runs the project | Separation of duties |
|---|---|---|
| `team` *(default)* | The full ten-role model — each role is a separate accountable person. | **Enforced.** Nobody reviews, approves or merges their own work. |
| `solo` | One operator holds **every** role and checks their own work. | **Relaxed for that one operator only** — they may review, approve and merge their own PRs and record their own stage sign-offs. |

The mode changes **who signs**, never **what must be true**. All verification, review, and release readiness criteria and CI checks apply identically in both modes.

## Stays true in **every** mode (never relaxed)

- **Client approvals (requirements, scope, and production release)** need the real client with cited evidence — never self-approved.
- **Honesty in verification** — never claim a test, scan, build or deployment passed unless it was run and seen to pass.
- **Secrets and data** — no real secrets, keys, `.env` files or real client data.
- **Traceability** — the full ID/trace chain and the append-only `APPROVALS_LOG.md`.

## Where this value is read

| Rule / file | Uses `delivery_mode` for |
|---|---|
| `.claude/rules/00-operating-model.md` → *Solo Mode* / *Team Mode* | Whether one operator may hold all roles and check their own work; whether the one-role-per-session rule is enforced |
| `.claude/rules/02-delivery-lifecycle.md` → *Solo mode* | Whether lifecycle sign-offs collapse to one operator (except client approvals) |
| `.claude/rules/03-traceability-and-records.md` | Who may record sign-offs and move board columns |
| `.claude/rules/05-engineering-guardrails.md` → *Source control* | Whether the operator may review/approve/merge their own PR |
| `docs/governance/TEAM.md` | The "never approves own work" exception |
| `.claude/hooks/role-tracker.mjs`, `.claude/hooks/role-dispatch.mjs` | Enforce it at runtime — in `solo` they allow in-session role switching and drop the role-lane checks; in `team` they enforce one role per session and all separation-of-duties checks. Fail-safe is `team`. |
| `apps/api` → `ProjectDeliveryModeProvider` | Whether to send the Team-Mode role-transition Teams notification (via the `PROJECT_DELIVERY_MODES` env var surfaced from this file; `ADR-002`) |