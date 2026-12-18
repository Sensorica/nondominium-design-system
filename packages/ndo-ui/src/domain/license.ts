/**
 * License binding rules for the Layer 0 prototype.
 *
 * Mirrors `LicenseKind` and `check_license_coherence` in crates/shared, and the
 * opening-only relicensing ratchet in zome_resource integrity. A license is a
 * separate, versionable record — it does not change Layer 0 classification.
 */
import type { LicenseBinding, LicenseKind } from './types.js';

export const LICENSE_KINDS: readonly LicenseKind[] = [
  'Proprietary',
  'Permissive',
  'Copyleft',
  'PeerProductionLicense',
  'OvnLicense',
  'Custom'
];

export interface LicenseIssue {
  ruleId: string;
  message: string;
  severity: 'Hard' | 'Soft';
}

export interface LicenseCheck {
  ok: boolean;
  reason: string | null;
  /** Soft notes. They do not block a bind or an opening move. */
  advisory: string[];
}

const LABELS: Record<LicenseKind, string> = {
  OvnLicense: 'OVN License',
  PeerProductionLicense: 'Peer Production License',
  Copyleft: 'Copyleft',
  Permissive: 'Permissive',
  Proprietary: 'Proprietary',
  Custom: 'Custom'
};

/** Higher means more open. Custom has no rank and cannot auto-move. */
export function opennessRank(kind: LicenseKind): number | null {
  switch (kind) {
    case 'Proprietary':
      return 0;
    case 'Permissive':
      return 1;
    case 'Copyleft':
      return 2;
    case 'PeerProductionLicense':
      return 3;
    case 'OvnLicense':
      return 4;
    case 'Custom':
      return null;
  }
}

export function isIrrevocable(kind: LicenseKind): boolean {
  return kind === 'OvnLicense';
}

/** Canonical SPDX short id for a family, before a more specific choice. */
export function spdxDefault(kind: LicenseKind): string | null {
  if (kind === 'Custom') return null;
  return defaultConcreteId(kind);
}

/** A token a repository can put in an SPDX license field. */
export function isSpdxToken(value: string): boolean {
  return /^(LicenseRef-)?[A-Za-z0-9][A-Za-z0-9.+-]*$/.test(value);
}

export interface ConcreteLicense {
  /** SPDX identifier, or a LicenseRef- name when the license is not on the SPDX list. */
  spdxId: string;
  label: string;
}

/** Common permissive licenses, named by their SPDX short identifiers. */
export const PERMISSIVE_LICENSES: readonly ConcreteLicense[] = [
  { spdxId: 'MIT', label: 'MIT' },
  { spdxId: 'Apache-2.0', label: 'Apache License 2.0' },
  { spdxId: 'BSD-2-Clause', label: 'BSD 2-Clause' },
  { spdxId: 'BSD-3-Clause', label: 'BSD 3-Clause' },
  { spdxId: 'ISC', label: 'ISC' },
  { spdxId: '0BSD', label: 'BSD Zero Clause' },
  { spdxId: 'BSL-1.0', label: 'Boost Software License 1.0' },
  { spdxId: 'Unlicense', label: 'The Unlicense' },
  { spdxId: 'CC0-1.0', label: 'CC0 1.0 Universal' }
];

/** Common copyleft licenses, including weak copyleft. */
export const COPYLEFT_LICENSES: readonly ConcreteLicense[] = [
  { spdxId: 'GPL-3.0-or-later', label: 'GNU GPL 3.0 or later' },
  { spdxId: 'GPL-3.0-only', label: 'GNU GPL 3.0 only' },
  { spdxId: 'GPL-2.0-or-later', label: 'GNU GPL 2.0 or later' },
  { spdxId: 'AGPL-3.0-or-later', label: 'GNU AGPL 3.0 or later' },
  { spdxId: 'LGPL-3.0-or-later', label: 'GNU LGPL 3.0 or later' },
  { spdxId: 'MPL-2.0', label: 'Mozilla Public License 2.0' },
  { spdxId: 'EPL-2.0', label: 'Eclipse Public License 2.0' },
  { spdxId: 'CC-BY-SA-4.0', label: 'Creative Commons Attribution-ShareAlike 4.0' },
  { spdxId: 'EUPL-1.2', label: 'European Union Public Licence 1.2' }
];

const SINGLE_LICENSES: Record<
  Exclude<LicenseKind, 'Permissive' | 'Copyleft' | 'Custom'>,
  ConcreteLicense
> = {
  OvnLicense: { spdxId: 'LicenseRef-OVN-0.1', label: 'OVN License 0.1' },
  PeerProductionLicense: { spdxId: 'LicenseRef-PPL', label: 'Peer Production License' },
  Proprietary: { spdxId: 'LicenseRef-AllRightsReserved', label: 'All rights reserved' }
};

/** Licenses offered once a family is chosen. Custom has none: the agent names it. */
export function concreteLicenses(kind: LicenseKind): readonly ConcreteLicense[] {
  switch (kind) {
    case 'Permissive':
      return PERMISSIVE_LICENSES;
    case 'Copyleft':
      return COPYLEFT_LICENSES;
    case 'Custom':
      return [];
    default:
      return [SINGLE_LICENSES[kind]];
  }
}

/** SPDX id stored when the agent does not pick a more specific license. */
export function defaultConcreteId(kind: LicenseKind): string | null {
  return concreteLicenses(kind)[0]?.spdxId ?? null;
}

export const CUSTOM_LICENSE_HELP =
  'Name it the way a repository would. If the license is on the SPDX License List, use that short identifier, such as Artistic-2.0. If it is not listed, use a LicenseRef- name, such as LicenseRef-MyLab-1.0.';

export function licenseLabel(kind: LicenseKind, customName?: string | null): string {
  const specific = customName?.trim();
  const named = specific
    ? concreteLicenses(kind).find((license) => license.spdxId === specific)
    : undefined;
  if (named) return named.label;
  if (kind === 'Custom') return specific || 'Custom';
  if (specific) return specific;
  return LABELS[kind];
}

/** Heading for a stored binding: the concrete license when we have one. */
export function licenseDisplay(
  kind: LicenseKind,
  licenseId?: string | null,
  customName?: string | null
): string {
  return licenseLabel(kind, licenseId || customName);
}

export function licenseAttaches(nature: string | null | undefined): boolean {
  return nature === 'Digital' || nature === 'Hybrid';
}

/**
 * Suggested license for a new Digital NDO under Commons or Nondominium.
 * A suggestion only: the creator can pick another kind or leave it unbound.
 */
export function suggestedLicenseKind(
  nature: string | null | undefined,
  regime: string | null | undefined
): LicenseKind | null {
  if (nature !== 'Digital') return null;
  if (regime !== 'Commons' && regime !== 'Nondominium') return null;
  return canBind(nature, regime, 'OvnLicense').ok ? 'OvnLicense' : null;
}

/** OVN first when it is the suggestion; otherwise the openness ladder. */
export function licenseKindOrder(
  nature: string | null | undefined,
  regime: string | null | undefined
): readonly LicenseKind[] {
  const suggested = suggestedLicenseKind(nature, regime);
  if (!suggested) return LICENSE_KINDS;
  return [suggested, ...LICENSE_KINDS.filter((kind) => kind !== suggested)];
}

export function defaultLicenseId(kind: LicenseKind, customName?: string | null): string {
  const chosen = customName?.trim();
  if (chosen) return chosen;
  return defaultConcreteId(kind) ?? 'Custom';
}

export function defaultLicenseVersion(kind: LicenseKind, customName?: string | null): string {
  return defaultLicenseId(kind, customName);
}

export function checkLicenseCoherence(
  nature: string | null | undefined,
  regime: string | null | undefined,
  kind: LicenseKind
): LicenseIssue[] {
  const issues: LicenseIssue[] = [];

  if (!licenseAttaches(nature)) {
    issues.push({
      ruleId: 'license_requires_digital_nature',
      message: `A license attaches to the digital face of a resource; ${nature ?? 'this nature'} cannot carry one.`,
      severity: 'Hard'
    });
  }

  if (kind === 'OvnLicense' && regime !== 'Commons' && regime !== 'Nondominium') {
    issues.push({
      ruleId: 'ovn_license_requires_commons_or_nondominium',
      message: `The OVN License software module binds only Commons or Nondominium NDOs (REQ-OVN-L-01); this NDO is ${regime ?? 'unclassified'}.`,
      severity: 'Hard'
    });
  }

  if (
    kind === 'Proprietary' &&
    (regime === 'Commons' || regime === 'Public' || regime === 'Nondominium')
  ) {
    issues.push({
      ruleId: 'proprietary_license_encloses_open_regime',
      message: `A proprietary license cannot enclose a ${regime} resource.`,
      severity: 'Hard'
    });
  }

  if ((kind === 'PeerProductionLicense' || kind === 'Copyleft') && regime === 'Private') {
    issues.push({
      ruleId: 'reciprocity_license_on_private_regime',
      message:
        'A copyleft / Peer Production License expresses reciprocity; a Private (individually owned) regime is an unusual pairing.',
      severity: 'Soft'
    });
  }

  return issues;
}

function fromIssues(issues: LicenseIssue[]): LicenseCheck {
  const hard = issues.find((issue) => issue.severity === 'Hard');
  return {
    ok: !hard,
    reason: hard?.message ?? null,
    advisory: issues.filter((issue) => issue.severity === 'Soft').map((issue) => issue.message)
  };
}

export function canBind(
  nature: string | null | undefined,
  regime: string | null | undefined,
  kind: LicenseKind
): LicenseCheck {
  return fromIssues(checkLicenseCoherence(nature, regime, kind));
}

/** Why a bound license cannot move at all. Null when opening moves may exist. */
export function relicensingFreezeReason(
  current: LicenseKind,
  regime: string | null | undefined
): string | null {
  if (isIrrevocable(current)) {
    return 'This license is irrevocable and cannot be changed (REQ-OVN-L-06).';
  }
  if (regime === 'Nondominium') {
    return "A Nondominium NDO's license is frozen; it cannot be relicensed.";
  }
  return null;
}

export function canRelicense(
  current: LicenseKind,
  next: LicenseKind,
  nature: string | null | undefined,
  regime: string | null | undefined
): LicenseCheck {
  const frozen = relicensingFreezeReason(current, regime);
  if (frozen) return { ok: false, reason: frozen, advisory: [] };
  if (current === next) {
    return { ok: false, reason: 'That is already the current license.', advisory: [] };
  }
  const oldRank = opennessRank(current);
  const newRank = opennessRank(next);
  if (oldRank == null || newRank == null) {
    return {
      ok: false,
      reason:
        'Relicensing to or from a Custom license cannot be auto-validated; it must be handled through governance, not an integrity update.',
      advisory: []
    };
  }
  if (newRank < oldRank) {
    return {
      ok: false,
      reason: `Relicensing is opening-only: cannot move from ${licenseLabel(current)} to the more enclosed ${licenseLabel(next)} (REQ-OVN-L-06).`,
      advisory: []
    };
  }
  return canBind(nature, regime, next);
}

export function makeLicenseBinding(input: {
  ndoHash: string;
  kind: LicenseKind;
  customName?: string | null;
  boundBy: string;
  boundAt?: number;
  coverageExplicit?: boolean;
  note?: string | null;
}): LicenseBinding {
  const custom = input.kind === 'Custom' ? input.customName?.trim() || null : null;
  const licenseId = defaultLicenseId(input.kind, input.customName);
  return {
    ndo_identity_hash: input.ndoHash,
    kind: input.kind,
    custom_name: custom,
    license_id: licenseId,
    license_version: defaultLicenseVersion(input.kind, input.customName),
    spdx_id: input.kind === 'Custom' ? (custom && isSpdxToken(custom) ? custom : null) : licenseId,
    coverage_explicit: input.coverageExplicit ?? true,
    bound_by: input.boundBy,
    bound_at: input.boundAt ?? Date.now() * 1000,
    note: input.note ?? null
  };
}

export const GRANT_TERMS_VERSION = 'OVN-stewardship-grant-0.1';

export function grantTermsHash(): string {
  return `grant-terms:${GRANT_TERMS_VERSION}`;
}

export function settlementLabel(destination: {
  kind: string;
  agent?: string;
  ndo_hash?: string;
  reference?: string;
}): string {
  if (destination.kind === 'Agent') return `Agent wallet ${destination.agent ?? ''}`.trim();
  if (destination.kind === 'NdoTreasury') return `NDO treasury ${destination.ndo_hash ?? ''}`.trim();
  return destination.reference?.trim() || 'External account';
}

export function stewardLabel(ref: {
  kind: string;
  org_name?: string;
  agent?: string | null;
  custodian_org?: string;
  representative?: string;
}): string {
  if (ref.kind === 'Custodian') return ref.org_name?.trim() || 'Custodian';
  if (ref.kind === 'NamedRepresentative') return ref.agent?.trim() || 'Named representative';
  const org = ref.custodian_org?.trim() || 'Custodian';
  const rep = ref.representative?.trim() || 'representative';
  return `${org} and ${rep}`;
}
