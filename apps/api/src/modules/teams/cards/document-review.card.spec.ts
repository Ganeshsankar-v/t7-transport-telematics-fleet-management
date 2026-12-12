import {
  DOCUMENT_REVIEW_COMMENT_ID,
  DOCUMENT_REVIEW_VERBS,
  documentReviewCard,
  documentReviewLinkCard,
} from './document-review.card';
import { generalNotificationCard, qaReportCard } from './notification.cards';

describe('documentReviewCard', () => {
  const input = {
    title: 'BRD — review required',
    projectId: 'P-1',
    projectName: 'AI SDLC Orchestrator',
    documentId: 'BRD-001',
    documentTitle: 'Business Requirements',
    version: '1.0',
    contentHash: 'sha256:abc',
    skill: 'business-analysis',
    stage: 'BRD Approval',
    assignee: 'ganesan.rt',
    status: 'Pending Review',
    documentUrl: 'https://example.test/brd',
    approvalRequestId: 'AR-001',
    timestamp: '2026-12-04T00:00:00.000Z',
  };

  it('is a v1.5 Adaptive Card with a FactSet and a comment input', () => {
    const card = documentReviewCard(input);
    expect(card.type).toBe('AdaptiveCard');
    expect(card.version).toBe('1.5');

    const factSet = (card.body as Array<Record<string, unknown>>).find(
      (b) => b.type === 'FactSet',
    );
    expect(factSet).toBeDefined();
    const titles = (factSet!.facts as Array<{ title: string }>).map(
      (f) => f.title,
    );
    expect(titles).toEqual(
      expect.arrayContaining(['Project', 'Version', 'Skill', 'Status']),
    );

    const comment = (card.body as Array<Record<string, unknown>>).find(
      (b) => b.id === DOCUMENT_REVIEW_COMMENT_ID,
    );
    expect(comment).toMatchObject({ type: 'Input.Text', isMultiline: true });
  });

  it('has an OpenUrl plus exactly 5 Action.Execute decision actions', () => {
    const card = documentReviewCard(input);
    const actions = card.actions as Array<Record<string, unknown>>;

    const openUrl = actions.filter((a) => a.type === 'Action.OpenUrl');
    expect(openUrl).toHaveLength(1);
    expect(openUrl[0].url).toBe(input.documentUrl);

    const execs = actions.filter((a) => a.type === 'Action.Execute');
    expect(execs).toHaveLength(5);
    expect(execs.map((a) => a.verb).sort()).toEqual(
      [...DOCUMENT_REVIEW_VERBS].sort(),
    );
  });

  it('carries the approval context in every Action.Execute data payload', () => {
    const card = documentReviewCard(input);
    const execs = (card.actions as Array<Record<string, unknown>>).filter(
      (a) => a.type === 'Action.Execute',
    );
    for (const action of execs) {
      expect(action.data).toMatchObject({
        approvalRequestId: 'AR-001',
        documentId: 'BRD-001',
        version: '1.0',
        contentHash: 'sha256:abc',
        verb: action.verb,
      });
    }
  });
});

describe('documentReviewLinkCard (webhook / notify-only variant)', () => {
  const input = {
    title: 'BRD — review required',
    projectId: 'P-1',
    projectName: 'AI SDLC Orchestrator',
    documentId: 'BRD-001',
    documentTitle: 'Business Requirements',
    version: '1.0',
    contentHash: 'sha256:abc',
    skill: 'business-analysis',
    stage: 'BRD Approval',
    assignee: 'ganesan.rt',
    status: 'Pending Review',
    documentUrl: 'https://example.test/brd',
    approvalRequestId: 'AR-001',
    timestamp: '2026-12-04T00:00:00.000Z',
    dashboardUrl: 'http://localhost:5173',
  };

  it('has NO Action.Execute and NO Input.Text (notify-only)', () => {
    const card = documentReviewLinkCard(input);

    const actions = card.actions as Array<Record<string, unknown>>;
    expect(actions.some((a) => a.type === 'Action.Execute')).toBe(false);

    const inputs = (card.body as Array<Record<string, unknown>>).filter(
      (b) => b.type === 'Input.Text',
    );
    expect(inputs).toHaveLength(0);
  });

  it('keeps the FactSet header and has a single decide button deep-linking by key', () => {
    const card = documentReviewLinkCard(input);

    const factSet = (card.body as Array<Record<string, unknown>>).find(
      (b) => b.type === 'FactSet',
    );
    expect(factSet).toBeDefined();

    const actions = card.actions as Array<Record<string, unknown>>;
    expect(actions).toHaveLength(1);
    expect(actions[0].type).toBe('Action.OpenUrl');
    // With no workspace URL the single button falls back to the dashboard
    // Approval Center deep link for this request.
    expect(actions[0].url).toBe(
      'http://localhost:5173/teams/approvals?key=AR-001',
    );
  });

  it('points its single decide button at the workspace request details page when a workspace URL is set', () => {
    const card = documentReviewLinkCard({
      ...input,
      workspaceUrl: 'https://workspace.test/',
      dashboardKey: 'AR-001',
    });

    const actions = card.actions as Array<Record<string, unknown>>;
    expect(actions).toHaveLength(1);
    expect(actions[0].type).toBe('Action.OpenUrl');
    expect(actions[0].url).toBe(
      'https://workspace.test/tz_approvals/AR-001',
    );
  });

  it('renders the approval-center stats row when stats are supplied', () => {
    const card = documentReviewLinkCard({
      ...input,
      stats: { pending: 4, approved: 12, rejected: 1 },
      nextStage: 'FRD Generation',
    });
    const json = JSON.stringify(card);
    expect(json).toContain('"POD Approval Center"');
    expect(json).toContain('"Pending"');
    expect(json).toContain('"12"');
    expect(json).toContain('FRD Generation');
    expect(json).toContain('Blocked — awaiting this approval');
  });
});

describe('notification cards (shape)', () => {
  it('generalNotificationCard renders title + body as a v1.5 card', () => {
    const card = generalNotificationCard({ title: 'Hi', text: 'Body' });
    expect(card.type).toBe('AdaptiveCard');
    expect(card.version).toBe('1.5');
    const texts = (card.body as Array<Record<string, unknown>>).map(
      (b) => b.text,
    );
    expect(texts).toEqual(expect.arrayContaining(['Hi', 'Body']));
  });

  it('qaReportCard summarises pass/fail as facts + status', () => {
    const card = qaReportCard({
      title: 'QA complete',
      increment: 'Teams',
      passed: 10,
      failed: 0,
      openDefects: 0,
    });
    const factSet = (card.body as Array<Record<string, unknown>>).find(
      (b) => b.type === 'FactSet',
    );
    const facts = factSet!.facts as Array<{ title: string; value: string }>;
    expect(facts).toEqual(
      expect.arrayContaining([{ title: 'Passed', value: '10' }]),
    );
    const status = (card.body as Array<Record<string, unknown>>).some(
      (b) => b.text === 'All passing',
    );
    expect(status).toBe(true);
  });
});
