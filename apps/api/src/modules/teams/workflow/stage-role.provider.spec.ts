import { ConfigService } from '@nestjs/config';
import { validateStageRoleMap } from './stage-role.map';
import { StageRoleProvider } from './stage-role.provider';

const cfg = (value?: string): ConfigService =>
  ({ get: jest.fn(() => value) }) as unknown as ConfigService;

describe('StageRoleProvider', () => {
  it('uses the default map when no override is set', () => {
    const provider = new StageRoleProvider(cfg(undefined));
    expect(provider.roleForStage('SCOPE')).toBe('BA');
    expect(provider.roleForStage('BRD')).toBe('RA');
    expect(provider.roleForStage('FRD')).toBe('RA');
    expect(provider.roleForStage('SRS')).toBe('SA');
    expect(provider.roleForStage('HLD/LLD')).toBe('SA');
  });

  it('returns null for an unmapped stage', () => {
    const provider = new StageRoleProvider(cfg(undefined));
    expect(provider.roleForStage('UNKNOWN')).toBeNull();
  });

  it('replaces the default with a valid env override', () => {
    const provider = new StageRoleProvider(
      cfg('{"SCOPE":"PM","BRD":"BA"}'),
    );
    expect(provider.roleForStage('SCOPE')).toBe('PM');
    expect(provider.roleForStage('BRD')).toBe('BA');
    // Not present in the override → unmapped.
    expect(provider.roleForStage('SRS')).toBeNull();
  });

  it('ignores a blank override and keeps the default', () => {
    const provider = new StageRoleProvider(cfg('   '));
    expect(provider.roleForStage('SCOPE')).toBe('BA');
  });

  it('throws at construction on an override with an unknown role code', () => {
    expect(() => new StageRoleProvider(cfg('{"SCOPE":"BOSS"}'))).toThrow(
      /unknown role "BOSS"/,
    );
  });
});

describe('validateStageRoleMap', () => {
  it('accepts a map of known role codes', () => {
    expect(validateStageRoleMap({ SCOPE: 'BA', SRS: 'SA' })).toEqual({
      SCOPE: 'BA',
      SRS: 'SA',
    });
  });

  it('throws on an unknown role code', () => {
    expect(() => validateStageRoleMap({ SCOPE: 'NOPE' })).toThrow(
      /stage "SCOPE" maps to unknown role "NOPE"/,
    );
  });
});
