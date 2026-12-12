---
paths:
  - "docs/roles/ra/requirements/**"
  - "docs/roles/ba/scope/**"
  - "docs/roles/sa/architecture/**"
  - "docs/roles/ux/ui-ux/**"
  - "docs/roles/qa/test-cases/**"
  - "docs/roles/sec/security/**"
  - "docs/roles/ops/deployment/**"
---

# Path rule — project documents

- Before editing a document, read its header. If its status is `Approved`, **do not edit it in place**. Create the next version and reference the `CR-###` or `Q-###` that justifies it (Rule 03).
- **BA-to-Design handover documents are read-only final baselines in POD-Base:** `docs/roles/ra/**`, `docs/roles/ba/scope/scope-document*.md`, `docs/roles/sa/architecture/{hld,lld,database-design,application-flow,api-specification,openapi}*`, `docs/roles/ux/**`, `docs/scope/**`, and `docs/requirements/**` are provided by the BA-to-Design team at Web Sign-off. Never regenerate or modify them inside POD-Base; route out-of-scope or doc changes back to the BA-to-Design team via a Change Request (`CR-###` / `CR candidate`).
- Only the owning role edits retained POD-Base documents. Owners: test-cases → QA; security → SEC; deployment → OPS; ADRs/failure-recovery → SA.
- New POD-Base documents start from the matching template in `docs/templates/`.
