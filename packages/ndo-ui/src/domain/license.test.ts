import { describe, expect, test } from 'bun:test';
import {
  canBind,
  canRelicense,
  isIrrevocable,
  licenseKindOrder,
  concreteLicenses,
  opennessRank,
  relicensingFreezeReason,
  spdxDefault,
  suggestedLicenseKind
} from './license.js';

describe('openness ladder', () => {
  test('ranks proprietary below permissive below copyleft below peer production below OVN', () => {
    expect(opennessRank('Proprietary')).toBe(0);
    expect(opennessRank('Permissive')).toBe(1);
    expect(opennessRank('Copyleft')).toBe(2);
    expect(opennessRank('PeerProductionLicense')).toBe(3);
    expect(opennessRank('OvnLicense')).toBe(4);
    expect(opennessRank('Custom')).toBeNull();
  });

  test('only the OVN License is irrevocable', () => {
    expect(isIrrevocable('OvnLicense')).toBe(true);
    expect(isIrrevocable('Permissive')).toBe(false);
  });

  test('SPDX defaults name the usual license for the family', () => {
    expect(spdxDefault('OvnLicense')).toBe('LicenseRef-OVN-0.1');
    expect(spdxDefault('PeerProductionLicense')).toBe('LicenseRef-PPL');
    expect(spdxDefault('Permissive')).toBe('MIT');
    expect(spdxDefault('Copyleft')).toBe('GPL-3.0-or-later');
  });
});

describe('concreteLicenses', () => {
  test('copyleft and permissive offer a list; custom does not', () => {
    expect(concreteLicenses('Permissive').some((license) => license.spdxId === 'Apache-2.0')).toBe(
      true
    );
    expect(concreteLicenses('Copyleft').some((license) => license.spdxId === 'AGPL-3.0-or-later')).toBe(
      true
    );
    expect(concreteLicenses('OvnLicense')).toEqual([
      { spdxId: 'LicenseRef-OVN-0.1', label: 'OVN License 0.1' }
    ]);
    expect(concreteLicenses('Custom')).toEqual([]);
  });
});

describe('suggestedLicenseKind', () => {
  test('suggests the OVN License first for a new Digital Commons or Nondominium NDO', () => {
    expect(suggestedLicenseKind('Digital', 'Commons')).toBe('OvnLicense');
    expect(suggestedLicenseKind('Digital', 'Nondominium')).toBe('OvnLicense');
    expect(licenseKindOrder('Digital', 'Commons')[0]).toBe('OvnLicense');
  });

  test('does not suggest OVN for physical NDOs or other regimes', () => {
    expect(suggestedLicenseKind('Physical', 'Commons')).toBeNull();
    expect(suggestedLicenseKind('Digital', 'Private')).toBeNull();
    expect(suggestedLicenseKind('Hybrid', 'Commons')).toBeNull();
  });
});

describe('canBind', () => {
  test('rejects any license on a physical NDO', () => {
    const check = canBind('Physical', 'Commons', 'Permissive');
    expect(check.ok).toBe(false);
    expect(check.reason).toContain('digital face');
  });

  test('rejects the OVN License off Commons and Nondominium', () => {
    expect(canBind('Digital', 'Private', 'OvnLicense').ok).toBe(false);
    expect(canBind('Digital', 'Commons', 'OvnLicense').ok).toBe(true);
    expect(canBind('Hybrid', 'Nondominium', 'OvnLicense').ok).toBe(true);
  });

  test('rejects a proprietary license on Commons, Public, and Nondominium', () => {
    expect(canBind('Digital', 'Commons', 'Proprietary').ok).toBe(false);
    expect(canBind('Digital', 'Public', 'Proprietary').ok).toBe(false);
    expect(canBind('Digital', 'Nondominium', 'Proprietary').ok).toBe(false);
    expect(canBind('Digital', 'Private', 'Proprietary').ok).toBe(true);
  });

  test('copyleft on Private is allowed, with an advisory', () => {
    const check = canBind('Digital', 'Private', 'Copyleft');
    expect(check.ok).toBe(true);
    expect(check.advisory.length).toBe(1);
  });
});

describe('canRelicense', () => {
  test('allows proprietary to permissive and rejects the reverse', () => {
    expect(canRelicense('Proprietary', 'Permissive', 'Digital', 'Private').ok).toBe(true);
    const closing = canRelicense('Permissive', 'Proprietary', 'Digital', 'Private');
    expect(closing.ok).toBe(false);
    expect(closing.reason).toContain('opening-only');
  });

  test('rejects a change away from the OVN License', () => {
    const check = canRelicense('OvnLicense', 'Copyleft', 'Digital', 'Commons');
    expect(check.ok).toBe(false);
    expect(relicensingFreezeReason('OvnLicense', 'Commons')).toContain('irrevocable');
  });

  test('freezes any license on a Nondominium NDO', () => {
    const check = canRelicense('Permissive', 'Copyleft', 'Digital', 'Nondominium');
    expect(check.ok).toBe(false);
    expect(check.reason).toContain('frozen');
  });

  test('rejects a move to or from Custom', () => {
    expect(canRelicense('Proprietary', 'Custom', 'Digital', 'Private').ok).toBe(false);
    expect(canRelicense('Custom', 'Permissive', 'Digital', 'Private').ok).toBe(false);
  });
});
