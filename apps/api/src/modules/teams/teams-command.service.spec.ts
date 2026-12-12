import { TeamsCommandService } from './teams-command.service';

/** Pure parser — no I/O. Covers every grammar rule. */
describe('TeamsCommandService', () => {
  const svc = new TeamsCommandService();

  it('parses APPROVE <id> as a command with no reason', () => {
    expect(svc.parse('APPROVE AR-001')).toEqual({
      kind: 'command',
      verb: 'approve',
      requestKey: 'AR-001',
      reason: undefined,
    });
  });

  it('is case-insensitive and trims', () => {
    expect(svc.parse('  approve ar-001  ')).toEqual({
      kind: 'command',
      verb: 'approve',
      requestKey: 'ar-001',
      reason: undefined,
    });
  });

  it('parses REJECT <id> - <reason>', () => {
    expect(svc.parse('REJECT AR-002 - missing NFRs')).toEqual({
      kind: 'command',
      verb: 'reject',
      requestKey: 'AR-002',
      reason: 'missing NFRs',
    });
  });

  it('parses CHANGES / QUESTION / HOLD with a reason', () => {
    expect(svc.parse('CHANGES AR-003 - fix section 4')).toMatchObject({
      kind: 'command',
      verb: 'changes',
      reason: 'fix section 4',
    });
    expect(svc.parse('QUESTION AR-003 - which env?')).toMatchObject({
      kind: 'command',
      verb: 'question',
      reason: 'which env?',
    });
    expect(svc.parse('HOLD AR-003 - pending client')).toMatchObject({
      kind: 'command',
      verb: 'hold',
      reason: 'pending client',
    });
  });

  it('a verb with no id is ambiguous', () => {
    expect(svc.parse('APPROVE')).toEqual({ kind: 'ambiguous', verb: 'approve' });
    expect(svc.parse('REJECT')).toEqual({ kind: 'ambiguous', verb: 'reject' });
  });

  it('REJECT/CHANGES/QUESTION/HOLD with id but no reason is an error', () => {
    expect(svc.parse('REJECT AR-002')).toMatchObject({ kind: 'error' });
    expect(svc.parse('CHANGES AR-002')).toMatchObject({ kind: 'error' });
    expect(svc.parse('QUESTION AR-002')).toMatchObject({ kind: 'error' });
    expect(svc.parse('HOLD AR-002')).toMatchObject({ kind: 'error' });
  });

  it('APPROVE does not require a reason', () => {
    expect(svc.parse('APPROVE AR-002')).toMatchObject({ kind: 'command' });
  });

  it('parses HELP', () => {
    expect(svc.parse('help')).toEqual({ kind: 'help' });
    expect(svc.parse('HELP')).toEqual({ kind: 'help' });
  });

  it('parses STATUS <id>', () => {
    expect(svc.parse('STATUS AR-001')).toEqual({
      kind: 'status',
      requestKey: 'AR-001',
    });
  });

  it('STATUS with no id is an error', () => {
    expect(svc.parse('STATUS')).toMatchObject({ kind: 'error' });
  });

  it.each(['OK', 'ok', 'YES', 'Done', 'thanks', 'looks good to me', ''])(
    'treats conversational text %p as ignore (never an approval)',
    (text) => {
      expect(svc.parse(text)).toEqual({ kind: 'ignore' });
    },
  );

  describe('key-first grammar', () => {
    it('parses <key> OK as approve', () => {
      expect(svc.parse('SS-BRD-001 OK')).toEqual({
        kind: 'command',
        verb: 'approve',
        requestKey: 'SS-BRD-001',
        reason: undefined,
      });
    });

    it('keywords are case-insensitive and the key keeps its case', () => {
      expect(svc.parse('ar-104 ok')).toEqual({
        kind: 'command',
        verb: 'approve',
        requestKey: 'ar-104',
        reason: undefined,
      });
    });

    it('parses <key> NOT OK as reject with reason "NOT OK"', () => {
      expect(svc.parse('SS-BRD-001 not ok')).toEqual({
        kind: 'command',
        verb: 'reject',
        requestKey: 'SS-BRD-001',
        reason: 'NOT OK',
      });
    });

    it('parses <key> CHANGE REQUIRED: <comments> as changes', () => {
      expect(svc.parse('AR-104 CHANGE REQUIRED: add NFRs')).toEqual({
        kind: 'command',
        verb: 'changes',
        requestKey: 'AR-104',
        reason: 'add NFRs',
      });
    });

    it('CHANGE REQUIRED with no comments is an error', () => {
      expect(svc.parse('AR-104 CHANGE REQUIRED')).toMatchObject({
        kind: 'error',
      });
      expect(svc.parse('AR-104 CHANGE REQUIRED:')).toMatchObject({
        kind: 'error',
      });
    });

    it('bare OK and OK after a non-key word stay ignored', () => {
      expect(svc.parse('OK')).toEqual({ kind: 'ignore' });
      expect(svc.parse('sounds OK')).toEqual({ kind: 'ignore' });
      expect(svc.parse("that's OK")).toEqual({ kind: 'ignore' });
    });

    it('existing verb-first formats are unchanged', () => {
      expect(svc.parse('APPROVE AR-104')).toMatchObject({
        kind: 'command',
        verb: 'approve',
      });
      expect(svc.parse('REJECT AR-104 - missing NFRs')).toMatchObject({
        kind: 'command',
        verb: 'reject',
      });
    });
  });
});
