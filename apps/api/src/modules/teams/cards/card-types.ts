/** Shared Adaptive Card types and helpers for the Teams card templates. */

/** An Adaptive Card v1.5 document. */
export interface AdaptiveCardDocument {
  type: 'AdaptiveCard';
  $schema: string;
  version: '1.5';
  body: unknown[];
  actions?: unknown[];
  [key: string]: unknown;
}

export const ADAPTIVE_CARD_SCHEMA =
  'http://adaptivecards.io/schemas/adaptive-card.json';

/** A single fact in a FactSet. */
export interface Fact {
  title: string;
  value: string;
}

/** Common inputs shared by most notification cards. */
export interface BaseCardInput {
  title: string;
  /** Optional free-text message/body. */
  text?: string;
  /** Facts rendered as a FactSet. */
  facts?: Fact[];
  /** A short status label (e.g. 'Approved', 'Failed'). */
  status?: string;
  /** ISO timestamp; defaults to now. */
  timestamp?: string;
  /** Optional links rendered as OpenUrl actions. */
  links?: { title: string; url: string }[];
}

/** Base scaffolding every card shares: header, optional facts, footer timestamp. */
export function baseCard(input: BaseCardInput): AdaptiveCardDocument {
  const body: unknown[] = [
    {
      type: 'TextBlock',
      text: input.title,
      weight: 'Bolder',
      size: 'Large',
      wrap: true,
    },
  ];

  if (input.status) {
    body.push({
      type: 'TextBlock',
      text: input.status,
      weight: 'Bolder',
      spacing: 'Small',
      wrap: true,
    });
  }

  if (input.text) {
    body.push({ type: 'TextBlock', text: input.text, wrap: true });
  }

  if (input.facts && input.facts.length > 0) {
    body.push({ type: 'FactSet', facts: input.facts });
  }

  body.push({
    type: 'TextBlock',
    text: input.timestamp ?? new Date().toISOString(),
    size: 'Small',
    isSubtle: true,
    spacing: 'Medium',
  });

  const card: AdaptiveCardDocument = {
    type: 'AdaptiveCard',
    $schema: ADAPTIVE_CARD_SCHEMA,
    version: '1.5',
    body,
  };

  if (input.links && input.links.length > 0) {
    card.actions = input.links.map((l) => ({
      type: 'Action.OpenUrl',
      title: l.title,
      url: l.url,
    }));
  }

  return card;
}
