import { Injectable } from '@nestjs/common';
import { DecisionVerb } from './teams-approval.service';

/**
 * Parsed shapes for an inbound text message. Everything that is not an explicit
 * command falls through to `ignore` — normal conversation is NEVER treated as
 * an approval.
 */
export type ParsedCommand =
  | { kind: 'command'; verb: DecisionVerb; requestKey?: string; reason?: string }
  | { kind: 'help' }
  | { kind: 'status'; requestKey: string }
  | { kind: 'ignore' }
  | { kind: 'ambiguous'; verb: DecisionVerb }
  | { kind: 'error'; message: string };

const VERBS: Record<string, DecisionVerb> = {
  APPROVE: 'approve',
  REJECT: 'reject',
  CHANGES: 'changes',
  QUESTION: 'question',
  HOLD: 'hold',
};

/** Verbs that require a reason when issued as a text command. */
const REASON_REQUIRED: ReadonlySet<DecisionVerb> = new Set([
  'reject',
  'changes',
  'question',
  'hold',
]);

/**
 * Parses an inbound Teams text message into a command.
 *
 * Grammar (case-insensitive, trimmed):
 *   <VERB> [<REQUEST-ID>] [- <reason>]   VERB in approve|reject|changes|question|hold
 *   STATUS <REQUEST-ID>
 *   HELP
 *   <KEY> OK                             -> approve
 *   <KEY> NOT OK                         -> reject (reason "NOT OK")
 *   <KEY> CHANGE REQUIRED: <comments>    -> changes (comments required)
 *
 * <KEY> is a request or document key token (e.g. AR-104, SS-BRD-001): letters/
 * digits with at least one dash, so conversational "sounds OK" never matches.
 *
 * Rules:
 *   - A verb with NO id is `ambiguous` (which request?).
 *   - reject/changes/question/hold with no reason is an `error`.
 *   - CHANGE REQUIRED with no comments is an `error`.
 *   - Bare OK / YES / DONE / THANKS / anything not matching a verb is `ignore`.
 *
 * Pure function: no I/O, fully unit-testable.
 */
@Injectable()
export class TeamsCommandService {
  parse(text: string): ParsedCommand {
    const trimmed = (text ?? '').trim();
    if (trimmed === '') {
      return { kind: 'ignore' };
    }

    // First whitespace-delimited word is the keyword.
    const firstSpace = trimmed.search(/\s/);
    const firstToken = firstSpace === -1 ? trimmed : trimmed.slice(0, firstSpace);
    const keyword = firstToken.toUpperCase();
    const rest = firstSpace === -1 ? '' : trimmed.slice(firstSpace + 1).trim();

    if (keyword === 'HELP') {
      return { kind: 'help' };
    }

    if (keyword === 'STATUS') {
      const id = rest.split(/\s/)[0]?.trim();
      if (!id) {
        return {
          kind: 'error',
          message: 'STATUS requires a request id, e.g. "STATUS AR-001".',
        };
      }
      return { kind: 'status', requestKey: id };
    }

    const verb = VERBS[keyword];
    if (!verb) {
      // Key-first forms ("<KEY> OK", "<KEY> NOT OK", "<KEY> CHANGE REQUIRED:
      // <comments>"); anything else is normal conversation, never an approval.
      return this.parseKeyFirst(firstToken, rest) ?? { kind: 'ignore' };
    }

    // Split the remainder into "<id> - <reason>".
    const { requestKey, reason } = this.splitIdAndReason(rest);

    if (!requestKey) {
      return { kind: 'ambiguous', verb };
    }

    if (REASON_REQUIRED.has(verb) && !reason) {
      return {
        kind: 'error',
        message: `${keyword} requires a reason, e.g. "${keyword} ${requestKey} - <reason>".`,
      };
    }

    return { kind: 'command', verb, requestKey, reason };
  }

  /** Looks like a request/document key: letters/digits with at least one dash. */
  private static readonly KEY_PATTERN = /^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+$/;

  /**
   * Key-first grammar. `key` is the message's first token (original case),
   * `rest` the trimmed remainder. Returns null when it is not a key-first
   * command (so the caller falls through to `ignore`).
   */
  private parseKeyFirst(key: string, rest: string): ParsedCommand | null {
    if (rest === '' || !TeamsCommandService.KEY_PATTERN.test(key)) {
      return null;
    }
    if (/^OK$/i.test(rest)) {
      return { kind: 'command', verb: 'approve', requestKey: key, reason: undefined };
    }
    if (/^NOT\s+OK$/i.test(rest)) {
      return { kind: 'command', verb: 'reject', requestKey: key, reason: 'NOT OK' };
    }
    const change = /^CHANGE\s+REQUIRED(?:\s*:\s*(.*))?$/i.exec(rest);
    if (change) {
      const comments = change[1]?.trim();
      if (!comments) {
        return {
          kind: 'error',
          message: `CHANGE REQUIRED needs comments, e.g. "${key} CHANGE REQUIRED: <comments>".`,
        };
      }
      return { kind: 'command', verb: 'changes', requestKey: key, reason: comments };
    }
    return null;
  }

  /**
   * Splits "<id> - <reason>" (or "<id>") into its parts. The reason begins at
   * the first " - " (space-dash-space) separator; everything before it (first
   * token) is the request id.
   */
  private splitIdAndReason(rest: string): {
    requestKey?: string;
    reason?: string;
  } {
    if (rest === '') {
      return {};
    }
    const sepIndex = rest.indexOf(' - ');
    let idPart = rest;
    let reason: string | undefined;
    if (sepIndex !== -1) {
      idPart = rest.slice(0, sepIndex).trim();
      reason = rest.slice(sepIndex + 3).trim() || undefined;
    }
    const requestKey = idPart.split(/\s/)[0]?.trim() || undefined;
    return { requestKey, reason };
  }
}
