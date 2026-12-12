import { redact } from './redaction';

describe('redact', () => {
  it('masks top-level sensitive keys (case-insensitive)', () => {
    const out = redact({
      password: 'hunter2',
      Token: 'abc',
      SECRET: 'xyz',
      authorization: 'Bearer z',
      email: 'a@b.com',
    });
    expect(out).toEqual({
      password: '[REDACTED]',
      Token: '[REDACTED]',
      SECRET: '[REDACTED]',
      authorization: '[REDACTED]',
      email: 'a@b.com',
    });
  });

  it('masks nested and arrayed sensitive keys', () => {
    const out = redact({
      user: { name: 'x', accessToken: 't' },
      items: [{ secretKey: 's' }, { ok: 1 }],
    });
    expect(out).toEqual({
      user: { name: 'x', accessToken: '[REDACTED]' },
      items: [{ secretKey: '[REDACTED]' }, { ok: 1 }],
    });
  });

  it('does not mutate the original object', () => {
    const input = { password: 'p', keep: 1 };
    redact(input);
    expect(input.password).toBe('p');
  });

  it('passes primitives through unchanged', () => {
    expect(redact('hello')).toBe('hello');
    expect(redact(42)).toBe(42);
    expect(redact(null)).toBeNull();
  });

  it('handles circular references without throwing', () => {
    const a: Record<string, unknown> = { password: 'p' };
    a.self = a;
    const out = redact(a) as Record<string, unknown>;
    expect(out.password).toBe('[REDACTED]');
  });
});
