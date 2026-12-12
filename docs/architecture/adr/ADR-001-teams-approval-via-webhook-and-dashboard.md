# ADR-001 — Teams approval via Workflows webhook + dashboard decision page (no Azure Bot)

| Field | Value |
|---|---|
| ID | ADR-001 |
| Version | v0.1 (Draft) |
| Status | **Draft — pre-design approval.** Not a baselined decision. To be finalized under `hld-generation` at architecture approval. |
| Author role | SA |
| Reviewers | SEC, OPS |
| Approval ref | — (pending; records in APPROVALS_LOG.md once architecture review opens) |
| Related | R-001 (RAID_LOG), `docs/deployment/teams-entra-setup.md`, `docs/architecture/teams-integration-architecture.md` |

## Context

The approval loop needs a human in Microsoft Teams to approve/reject gated items (e.g. a task, a PR gate). All project hosting is **AWS** (CLAUDE.md). The implemented bot-inbound path (`SdkActivityVerifier`, `POST /api/v1/teams/activities`) requires an **Azure Bot registration + Entra app registration + tenant-admin consent** to receive interactive card button clicks via Microsoft Bot Framework. That standing Azure/Entra dependency and its consent path is logged as **R-001** and is currently tenant-gated and not done.

The SA wants an approval channel that keeps Teams as the surface but removes the Azure Bot / Entra admin-consent dependency.

## Decision

Adopt **Option 2: outbound Teams notification + dashboard decision page.**

1. The backend posts an **Adaptive Card** to the Teams channel via a **Workflows incoming webhook** (outbound only — no bot, no Entra app, no admin consent). The card states the item awaiting approval and carries a link to the dashboard approval page.
2. The approver opens the link, lands on the **existing dashboard** approval detail page, and clicks **Approve** or **Reject** (with a comment). Approve and Reject are two actions on the **same** page — no separate app or dashboard.
3. The backend records the decision (Postgres, as today) and **posts a result card back to the same channel** ("✅ Approved by <name>, <date>" / "❌ Rejected …").

The team therefore sees both the **request** and the **outcome** in Teams; only the single decision click happens in the browser.

### Identity
Approver identity comes from **dashboard authentication** (approver must be logged in), **not** from a link token alone. Links are signed, single-use and expiring, but the recorded approver is the authenticated dashboard user. (The bot path would have supplied an authenticated AAD user id for free — this is the accepted trade-off; see Consequences.)

## Scope of change (implementation, post-planning)
- **Reuse:** the Teams-integration dashboard and the approval **read** endpoints already on this branch.
- **Add:** one dashboard **approval detail page** (route in the existing app) with Approve/Reject buttons; one **write** endpoint (e.g. `POST /approvals/{id}/decision`); one **outbound** Workflows-webhook sender + result-card poster.
- **Keep dormant:** the bot-inbound path (`SdkActivityVerifier`, `/teams/activities`) stays behind `TEAMS_ENABLED=false` — not removed, so Option 1 remains available later without rework.

## Options considered

| # | Option | Teams buttons | Azure Bot / Entra consent | Verdict |
|---|---|---|---|---|
| 1 | Azure Bot registration (endpoint stays on AWS) | Yes (in-card) | **Required** (free registration, but admin consent) | Rejected for now — keeps R-001 open |
| **2** | **Workflows webhook + dashboard decision page** | No (link → dashboard) | **None** | **Chosen** |
| 3 | Email approvals via AWS SES | No | None | Fallback — weaker UX, no channel visibility |
| 4 | Switch to Slack | Yes | None (Slack app) | Rejected — org uses Teams |

## Consequences

**Positive**
- Removes the Azure Bot + Entra admin-consent dependency; **closes/retires R-001's consent exposure**.
- 100% AWS runtime; Azure footprint = none.
- Reuses existing dashboard + read endpoints; the implemented bot path is preserved, not discarded.

**Negative / accepted trade-offs**
- One extra click (open link) vs. an in-card button.
- Approver identity relies on dashboard auth, not an AAD-authenticated bot activity — mitigated by signed, single-use, expiring links **and** requiring login. SEC to confirm this is acceptable.
- Outbound Workflows webhook URL is a secret (channel post capability) — store in AWS Secrets Manager; rotate on leak.

## Open questions (for architecture review)
- **SEC** — raised as **Q-004** (Open): is dashboard-auth + signed-link identity acceptable in place of AAD-authenticated bot identity for an approval record? Any audit requirement that forces the bot path?
- **OPS** — raised as **Q-005** (Open): confirm the Workflows incoming webhook is permitted in the target tenant (some tenants disable it), and Secrets Manager storage + rotation for the webhook URL.
- **PM:** update **R-001** in RAID_LOG once this ADR is approved (dependency on Entra consent removed for the approval loop).

## What this ADR is NOT (status & boundaries)
This section is explicit so the draft is never mistaken for an agreed decision.

- **Not approved.** Status is `Draft`, Approval ref is blank. It becomes **v1.0** and is logged in `APPROVALS_LOG.md` **only** when architecture review completes and SEC + OPS sign off (Rule 02, Rule 03).
- **Not yet in the HLD.** There is no HLD at initialization. When `hld-generation` runs during design, this ADR gets listed in the HLD **§8 Architecture decisions** table — it is not part of any baseline until then.
- **Not a RAID change.** Retiring **R-001** is a **PM-owned** write to `RAID_LOG.md` (Rule 03), to be made **after** this ADR is approved. It is recorded here as a next step only — this document does **not** change the RAID log.
- **QUERIES rows raised (2026-12-05).** The SEC/OPS open questions are logged as **Q-004** (To: SEC) and **Q-005** (To: OPS) in `QUERIES.md`, both `Open` and non-blocking. They are clarifications against this pre-approval draft, **not** sign-off requests.

## Next steps (process, in order)
1. ~~SA loads `/role-solution-architect`.~~ **Done 2026-12-05.**
2. ~~SA raises the two open questions as `Q-###` rows in `QUERIES.md`.~~ **Done 2026-12-05 — Q-004 (SEC), Q-005 (OPS).**
3. SEC answers Q-004 and OPS answers Q-005 (early constraint confirmation per R-001). Fold any constraints back into this draft.
4. Carry this draft into `hld-generation` and list it in the HLD §8 ADR table.
5. SEC + OPS review — their sign-off on the HLD is required (Rule 02).
6. On architecture approval: set status `Approved`, bump to **v1.0**, record the row in `APPROVALS_LOG.md`; **PM** then updates **R-001** in `RAID_LOG.md`.