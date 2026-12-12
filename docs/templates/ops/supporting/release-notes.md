# Release notes template (production)

**Owner:** Release/DevOps (OPS) · **Readers:** BA, client, QA, SEC · **Used by:** `deployment-validation` (step 9), template 12 §5

Generated automatically after a successful **production** deploy by `scripts/release-notes/generate-release-notes.mjs --type release --version REL-x.y.z`.
The pipeline writes them to the job summary and to the deploy artifact (`release-notes.md`).
OPS commits them to `docs/roles/ops/deployment/releases/REL-x.y.z.md` through a PR under the release task.

Rules:
- Do not edit the generated facts (IDs, commits, SHAs, digests, approvals). If something is wrong, fix the source and regenerate.
- OPS completes **User-facing changes**, **Known issues** and **Accepted risks**. Take the wording from the approved scope, CRs and the SEC VAPT report. Never invent it.
- `Not available` means the pipeline could not find the value.

Everything below the marker is the generated document. `%%NAME%%` placeholders are filled by the script.

<!-- generated -->
# Release notes — %%RELEASE%% (%%APP%%)

| Field | Value |
|---|---|
| Project | %%PROJECT%% (%%PROJECT_CODE%%) |
| Release | %%RELEASE%% |
| App | %%APP%% |
| Environment | %%ENVIRONMENT%% |
| Commit deployed | `%%COMMIT%%` |
| Image tag / version | %%IMAGE_TAG%% |
| Image digest | %%IMAGE_DIGEST%% |
| CI run | %%BUILD_ID%% — %%RUN_URL%% |
| Deployed at (UTC) | %%GENERATED_AT%% |
| Changes since | `%%FROM%%`%%FROM_NOTE%% |
| Commits in range | %%COMMIT_COUNT%% (%%UNTRACED_COUNT%% without a TASK/DEF/CR ID) |

## User-facing changes

_To be completed by OPS from the approved scope and CRs. Plain language for the client._

## Tasks delivered

| Task | Title | REQ / AC | Owner role | Board status | Commits |
|---|---|---|---|---|---|
%%TASK_ROWS%%

## Defects fixed

| Defect | Commit subject | Commits |
|---|---|---|
%%DEF_ROWS%%

## Change requests delivered

| CR | Commit subject | Commits |
|---|---|---|
%%CR_ROWS%%

Requirements covered: %%REQ_LIST%%

## Database migrations

%%MIGRATION_LIST%%

## Known issues

_To be completed by OPS. Write "None known" if there are none._

## Accepted risks

_To be completed by OPS from the SEC VAPT report: SEC-### reference, risk, who accepted it. Write "None" if there are none._

## Rollback point

Previous production state: `%%FROM%%`. Rollback procedure: template 12 §4 for this release.

## Approvals (Release approval rows from APPROVALS_LOG.md)

| Date | Stage / artefact | Role | Name | Decision | Evidence |
|---|---|---|---|---|---|
%%APPROVAL_ROWS%%

## Not traceable

| Commit | Subject | Author | Date |
|---|---|---|---|
%%UNTRACED_ROWS%%
