import { makeLicenseBinding } from '../domain/license.js';
import { MOCK_AGENT_KEYS, MOCK_AGENT_NAMES } from './mockAgents.js';
import type { LicenseBinding, LicenseHistoryEntry } from '../domain/types.js';

const OVN_HASH = 'uhC0kDigitalNondominiumOvn01';
const FIRMWARE_HASH = 'uhC0kDigitalPrivateFirmware01';

const ovn = makeLicenseBinding({
  ndoHash: OVN_HASH,
  kind: 'OvnLicense',
  boundBy: MOCK_AGENT_KEYS.tibi,
  boundAt: 1710601000000000,
  coverageExplicit: true,
  note: 'Bound at publication. Irrevocable.'
});

const firmware = makeLicenseBinding({
  ndoHash: FIRMWARE_HASH,
  kind: 'Proprietary',
  boundBy: MOCK_AGENT_KEYS.lynn,
  boundAt: 1710701000000000,
  coverageExplicit: false,
  note: 'All rights reserved until the author opens it.'
});

export const MOCK_LICENSE_BY_NDO: Record<string, LicenseBinding> = {
  [OVN_HASH]: ovn,
  [FIRMWARE_HASH]: firmware
};

export const MOCK_LICENSE_HISTORY: Record<string, LicenseHistoryEntry[]> = {
  [OVN_HASH]: [
    {
      from_kind: null,
      to_kind: 'OvnLicense',
      from_label: 'Unbound',
      to_label: 'OVN License',
      agent: MOCK_AGENT_NAMES.tibi,
      at: ovn.bound_at
    }
  ],
  [FIRMWARE_HASH]: [
    {
      from_kind: null,
      to_kind: 'Proprietary',
      from_label: 'Unbound',
      to_label: 'Proprietary',
      agent: MOCK_AGENT_NAMES.lynn,
      at: firmware.bound_at
    }
  ]
};
