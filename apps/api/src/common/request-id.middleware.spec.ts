import { Request, Response } from 'express';
import { REQUEST_ID_HEADER, RequestIdMiddleware } from './request-id.middleware';

function mockRes() {
  const headers: Record<string, string> = {};
  return {
    setHeader: (k: string, v: string) => {
      headers[k] = v;
    },
    headers,
  } as unknown as Response & { headers: Record<string, string> };
}

describe('RequestIdMiddleware', () => {
  const mw = new RequestIdMiddleware();

  it('reuses an incoming x-request-id', () => {
    const req = { headers: { [REQUEST_ID_HEADER]: 'abc-123' } } as unknown as Request;
    const res = mockRes();
    const next = jest.fn();

    mw.use(req, res, next);

    expect((req as Request & { requestId: string }).requestId).toBe('abc-123');
    expect(res.headers[REQUEST_ID_HEADER]).toBe('abc-123');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('generates a uuid when the header is absent', () => {
    const req = { headers: {} } as unknown as Request;
    const res = mockRes();
    const next = jest.fn();

    mw.use(req, res, next);

    const id = (req as Request & { requestId: string }).requestId;
    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(res.headers[REQUEST_ID_HEADER]).toBe(id);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
