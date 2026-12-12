# Build notes template (QA handoff)

**Owner:** Release/DevOps (OPS) · **Reader:** QA · **Used by:** `test-case-execution` (TCE-02), `deployment-validation`

Generated automatically on every **dev** and **uat** deploy by `scripts/release-notes/generate-release-notes.mjs --type build`.
The pipeline writes them to the job summary and to the deploy artifact (`build-notes.md`).
OPS commits them to `docs/roles/ops/deployment/releases/builds/<app>-<sha7>-<env>.md` through a PR and hands them to QA with a `Handoff` `Q-###`.

Rules:
- Do not edit the generated facts (IDs, commits, SHAs, digests). If something is wrong, fix the source (commit message, `TASK_BOARD.md`) and regenerate.
- OPS completes only the **Known issues** section. Write `None known` if there are none. Never leave it blank.
- `Not available` means the pipeline could not find the value. It is not an error to hide.

Everything below the marker is the generated document. `%%NAME%%` placeholders are filled by the script.

<!-- generated -->
# Build notes — %%APP%% %%COMMIT_SHORT%% (%%ENVIRONMENT%%)

| Field | Value |
|---|---|
| Project | %%PROJECT%% (%%PROJECT_CODE%%) |
| App | %%APP%% |
| Environment | %%ENVIRONMENT%% |
| Target release | %%RELEASE%% |
| Commit | `%%COMMIT%%` |
| Image tag / version | %%IMAGE_TAG%% |
| Image digest | %%IMAGE_DIGEST%% |
| CI run | %%BUILD_ID%% — %%RUN_URL%% |
| Generated at (UTC) | %%GENERATED_AT%% |
| Changes since | `%%FROM%%`%%FROM_NOTE%% |
| Commits in range | %%COMMIT_COUNT%% (%%UNTRACED_COUNT%% without a TASK/DEF/CR ID) |

## Tasks included

| Task | Title | REQ / AC | Owner role | Board status | Commits |
|---|---|---|---|---|---|
%%TASK_ROWS%%

## Defects fixed — retest these

| Defect | Commit subject | Commits |
|---|---|---|
%%DEF_ROWS%%

## Change requests

| CR | Commit subject | Commits |
|---|---|---|
%%CR_ROWS%%

## Test focus

Requirements touched by the tasks above (run their `TC-*` first): %%REQ_LIST%%

## Database migrations

%%MIGRATION_LIST%%

## Known issues

_To be completed by OPS before handoff to QA. Write "None known" if there are none._

## Not traceable

Commits without a `TASK-###`, `DEF-###` or `CR-###` ID. Rule 03 treats these as a process defect; REV and OPS follow up.

| Commit | Subject | Author | Date |
|---|---|---|---|
%%UNTRACED_ROWS%%
