---
name: react-coding-standards
description: Coding standards for the React web app, owned by the Developer (web) and enforced by the Code Reviewer. Folder structure, component patterns, state and data fetching, error boundaries, forms and validation, accessibility, naming and testing. Use when writing, changing or reviewing any file under apps/web.
paths:
  - "apps/web/**"
---

# Standards: React web (`apps/web`)

**Owner:** DEV-WEB (applies) · REV (enforces) · Changes to this skill: a PR approved by the SA.
**Base stack:** React + TypeScript (strict), Vite, React Router, TanStack Query (server state), React Hook Form + Zod (forms), Vitest + React Testing Library (unit), Playwright (e2e). If the project's scaffold or an ADR differs, the ADR wins — and update this skill through a PR.

**Minimum code, nothing speculative** (Rule 06): no unused exports, abstractions, config options or "future" hooks. These standards never justify work outside the assigned task (Rule 01).

## Folder structure
```
apps/web/src/
  app/            # providers, router, layout shell, global error boundary
  features/<feature>/
    components/   # feature-only components
    hooks/        # useXxx hooks (queries, mutations, logic)
    pages/        # route-level components (one per SCR-###)
    schemas/      # zod schemas for the feature's forms
    api.ts        # types, query keys, the feature's api object, data hooks
    search.ts     # zod schema for URL-backed list state (page, search, filters, sort), if the feature has a list screen
    index.ts      # the feature's public exports only
  shared/
    components/
      ui/         # design-system primitives (button, input, dialog, table …) — tokens only, no business logic
      common/      # composite building blocks used by 2+ features (data-table, combobox, confirm-dialog …)
      layout/      # app shell (sidebar, header, page chrome)
    lib/          # utilities, formatters
    hooks/
  config/         # env access (typed), constants
e2e/              # Playwright specs, one per FLOW-###
```
- Features do not import from each other's internals — only through `index.ts`, or by moving the shared piece to `shared/`.
- API access goes **only** through `packages/api-client` (generated from `openapi.yaml`). No hand-written `fetch` or axios calls to the API — a hand-written HTTP client in `lib/` or anywhere else is a standards violation, not a style choice.
- `shared/components/` splits by role, not feature (`ui/`, `common/`, `layout/` as above). A component used by one feature belongs in that feature's `components/`.

## Components
- Function components with typed props (`type XxxProps = {...}`). No `any`. No default exports, except route pages if the router requires them.
- One component per file; file name = component name in PascalCase (`LoginForm.tsx`). Hooks are `useCamelCase.ts`.
- Keep components presentational. Logic goes in hooks. Components over ~150 lines get split.
- Styling uses design tokens (CSS variables or the theme) from the design system. **No hard-coded colours, spacing or fonts.**

## State and data
- Server state: TanStack Query only. Query keys come from a per-feature factory. Handle `isLoading`, `isError` and empty states explicitly — every state from the `SCR` design.
- Client state: local state first; React Context for app-wide concerns (auth session, theme). A global store only by ADR.
- Never put tokens in `localStorage`. Follow the auth standard in the LLD (default: httpOnly cookie, or an in-memory access token plus a refresh flow).

## Errors
- A global error boundary in `app/`, plus a route-level boundary per page. Map API errors from the standard error envelope (`code`, `message`, `details`) to user-facing messages defined in the design spec.
- Never show raw error or stack text to users. Report errors to the monitoring tool (Sentry, if adopted).

## Forms
- React Hook Form + Zod. Validation rules come **only** from the LLD/OpenAPI — never invent constraints. Field errors are announced to screen readers.

## Accessibility (WCAG 2.1 AA)
- Semantic HTML first; every input has a label; keyboard reachable; visible focus; `alt` text; colour contrast as in the design. Playwright runs `@axe-core/playwright` on each page in the e2e suite.

## Security (OWASP Top 10)
The client never replaces server-side checks, and it must not weaken them. These rules are the coding baseline. SEC's `security-review` (OWASP ASVS L2, ZAP) is still the release gate. Specific values (CSP, cookie and CSRF scheme, token lifetimes) come from the LLD and OPS. Do not make them up.
- **XSS (A03):** render data through JSX only. No `dangerouslySetInnerHTML`, `innerHTML`/`outerHTML`, `document.write`, `eval`, the `Function` constructor or string arguments to `setTimeout`. If an `SCR` really needs rich HTML, sanitize it with DOMPurify inside one shared component, under an ADR.
- **URLs and redirects (A01):** `href`/`src` values built from user or API data allow only `https:`, `http:` and `mailto:`. Never allow `javascript:` or `data:`. Post-login `returnTo`/`redirect` parameters accept same-origin relative paths only. Add `rel="noopener noreferrer"` to `target="_blank"` links.
- **Access control (A01):** route guards and hidden buttons are UX only. Never treat them as the authorization check. Never read roles or permissions from client-editable state (`localStorage`, query strings).
- **Session (A07):** store tokens as described in *State and data*. On logout, clear the session and the query cache (`queryClient.clear()`). Tokens, OTPs and personal data never go in URLs. With cookie auth, the api-client sends the CSRF token the LLD specifies.
- **Data exposure (A02, A05):** everything in the bundle and in `VITE_*` variables is public. It never holds secrets, write-capable keys or internal URLs. Do not serve production source maps publicly unless OPS approves; upload them to the monitoring tool instead. Never log tokens or personal data to the console or to Sentry (scrub them in `beforeSend`).
- **CSP (A05):** code must run under the Content Security Policy the LLD or OPS defines. That means no inline scripts and no inline event-handler strings.
- **Third-party code (A06, A08):** load no scripts from a CDN without Subresource Integrity (SRI). New dependencies follow Rule 05. Commit the lockfile.

## Naming
- Variables and functions in camelCase; components and types in PascalCase; constants in UPPER_SNAKE; booleans start with is/has/can; event handlers `handleX`, props `onX`.

## Testing
- Unit: each hook and each component with logic. Test behaviour through RTL queries by role or label, not implementation details.
- E2E: Playwright specs named after `TC-###`, using stable `data-testid` only where role or label queries cannot work.
- Coverage on changed code: ≥ 80% lines and ≥ 70% branches (CI-enforced).

## Before opening the PR
`lint`, `typecheck`, `test` and `build` all pass locally. Store unit test evidence under `reports/unit-tests/<task-id>/` (alongside any app-native `apps/web/reports/` output) and quote the commands, results, and evidence path in the PR.

## Teams approval integration

Development runs after build authorization and produces code plus a pull request for an assigned task. Report progress with `send_notification` (development started, feature completed, PR created, build result) and raise blockers/scope violations with `send_error_notification` + `request_human_clarification` (never implement on assumption). The approval step itself is the **PR review** (`pr-review` skill → `send_approval_request` to REV + an authorized human approver): **no merge without that approval, and never approve your own PR.** Full contract: [`docs/teams-approval-flow.md`](../../../docs/teams-approval-flow.md).
