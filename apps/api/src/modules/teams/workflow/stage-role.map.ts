/**
 * Declarative stage -> role-code map (the "Role Matrix", ADR-002).
 *
 * This is CONFIGURATION, not hard-coded role assignments: the default below is
 * overridable per deployment via the WORKFLOW_STAGE_ROLE_MAP env var (JSON), and
 * is validated at load. Keys are document-lifecycle stages (the NEXT_STAGE
 * ladder in teams-workflow.service.ts); values are pod role codes. It lets
 * onDecision tell when a stage transition hands work to a DIFFERENT role.
 */

/** The ten pod role codes (CLAUDE.md role table). A stage maps to one of these. */
export const KNOWN_ROLE_CODES = [
  'BA',
  'RA',
  'SA',
  'UX',
  'PM',
  'QA',
  'DEV',
  'REV',
  'SEC',
  'OPS',
] as const;

export type RoleCode = (typeof KNOWN_ROLE_CODES)[number];

/**
 * Default stage -> owning role, aligned to the governance ownership table
 * (Rule 02 / CLAUDE.md): scope -> BA; requirements (BRD, FRD) -> RA;
 * specification and design (SRS, HLD/LLD) -> SA. Overridable via env.
 */
export const DEFAULT_STAGE_ROLE_MAP: Record<string, RoleCode> = {
  SCOPE: 'BA',
  BRD: 'RA',
  FRD: 'RA',
  SRS: 'SA',
  'HLD/LLD': 'SA',
};

/**
 * Validates that every value is a known role code (keys are free-form stages).
 * Throws on the first bad entry so a misconfigured map fails fast at load rather
 * than silently mis-routing a handover at runtime (ADR-002 mitigation).
 */
export function validateStageRoleMap(
  map: Record<string, string>,
): Record<string, RoleCode> {
  const known = new Set<string>(KNOWN_ROLE_CODES);
  for (const [stage, role] of Object.entries(map)) {
    if (!known.has(role)) {
      throw new Error(
        `Invalid stage->role map: stage "${stage}" maps to unknown role ` +
          `"${role}" (expected one of ${KNOWN_ROLE_CODES.join(', ')})`,
      );
    }
  }
  return map as Record<string, RoleCode>;
}
