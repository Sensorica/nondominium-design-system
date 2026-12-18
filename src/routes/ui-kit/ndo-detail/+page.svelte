<svelte:head><title>NDO Detail — UI Kit</title></svelte:head>

<script lang="ts">
  import { base } from '$app/paths';
  import { browser } from '$app/environment';
  import { page } from '$app/state';
  import {
    AppShell,
    NdoDetailLayout,
    LifecycleTransitionModal,
    MOCK_NDOS,
    MOCK_LOBBY_PROFILE,
    MOCK_AGENT_KEYS,
    MOCK_AGENT_NAMES,
    MOCK_LICENSE_BY_NDO,
    MOCK_LICENSE_HISTORY,
    getMockInitiatorName,
    getMockGroups,
    applyMockNdoGroupAssociations,
    getAssociatedGroupIds,
    canBind,
    canRelicense,
    grantTermsHash,
    licenseLabel,
    makeLicenseBinding,
    type LegalStewardRef,
    type LegalStewardRole,
    type LicenseBinding,
    type LicenseHistoryEntry,
    type LicenseKind,
    type SettlementDestination,
    type StewardshipGrant
  } from '@nondominium/ndo-ui';

  const hash = $derived(
    browser ? (page.url.searchParams.get('hash') ?? MOCK_NDOS[0].hash) : MOCK_NDOS[0].hash
  );
  const descriptor = $derived(MOCK_NDOS.find((d) => d.hash === hash) ?? MOCK_NDOS[0]);
  const initiatorName = $derived(getMockInitiatorName(descriptor.hash));

  let groups = $state(getMockGroups());
  const associatedGroupIds = $derived(getAssociatedGroupIds(groups, descriptor.hash));

  let showTransitionModal = $state(false);
  let associateMessage = $state<string | null>(null);
  let joined = $state(false);
  let licenses = $state<Record<string, LicenseBinding>>({ ...MOCK_LICENSE_BY_NDO });
  let licenseHistory = $state<Record<string, LicenseHistoryEntry[]>>({ ...MOCK_LICENSE_HISTORY });
  let stewards = $state<Record<string, LegalStewardRole>>({});
  let grants = $state<Record<string, StewardshipGrant[]>>({});

  function bindHere(kind: LicenseKind, customName: string | null) {
    const check = canBind(descriptor.resource_nature, descriptor.property_regime, kind);
    if (!check.ok) throw new Error(check.reason ?? 'That license cannot be bound.');
    const binding = makeLicenseBinding({
      ndoHash: descriptor.hash,
      kind,
      customName,
      boundBy: MOCK_AGENT_KEYS.lynn,
      coverageExplicit: true
    });
    licenses = { ...licenses, [descriptor.hash]: binding };
    licenseHistory = {
      ...licenseHistory,
      [descriptor.hash]: [
        ...(licenseHistory[descriptor.hash] ?? []),
        {
          from_kind: null,
          to_kind: kind,
          from_label: 'Unbound',
          to_label: licenseLabel(kind, customName),
          agent: MOCK_AGENT_NAMES.lynn,
          at: binding.bound_at
        }
      ]
    };
  }

  function relicenseHere(kind: LicenseKind, customName: string | null) {
    const current = licenses[descriptor.hash];
    if (!current) throw new Error('No license is bound.');
    const check = canRelicense(
      current.kind,
      kind,
      descriptor.resource_nature,
      descriptor.property_regime
    );
    if (!check.ok) throw new Error(check.reason ?? 'That license change is not allowed.');
    const binding = makeLicenseBinding({
      ndoHash: descriptor.hash,
      kind,
      customName,
      boundBy: current.bound_by,
      coverageExplicit: true
    });
    licenses = { ...licenses, [descriptor.hash]: binding };
    licenseHistory = {
      ...licenseHistory,
      [descriptor.hash]: [
        ...(licenseHistory[descriptor.hash] ?? []),
        {
          from_kind: current.kind,
          to_kind: kind,
          from_label: licenseLabel(current.kind, current.custom_name),
          to_label: licenseLabel(kind, customName),
          agent: MOCK_AGENT_NAMES.lynn,
          at: binding.bound_at
        }
      ]
    };
  }

  function designateHere(input: {
    stewards: LegalStewardRef;
    can_initiate: boolean;
    can_hold_standing: boolean;
    receive_funds_destination: SettlementDestination;
  }) {
    stewards = {
      ...stewards,
      [descriptor.hash]: {
        ndo_identity_hash: descriptor.hash,
        ...input,
        designated_by: MOCK_AGENT_KEYS.lynn,
        designated_at: Date.now() * 1000
      }
    };
  }

  function signHere() {
    const steward = stewards[descriptor.hash];
    if (!steward) {
      throw new Error('Designate a legal steward and a settlement destination before signing a grant.');
    }
    const grant: StewardshipGrant = {
      ndo_identity_hash: descriptor.hash,
      contribution_hashes: [],
      author: MOCK_AGENT_NAMES.lynn,
      grant_terms_hash: grantTermsHash(),
      legal_steward: steward.stewards,
      settlement_destination: steward.receive_funds_destination,
      signed_at: Date.now() * 1000
    };
    grants = { ...grants, [descriptor.hash]: [...(grants[descriptor.hash] ?? []), grant] };
  }

  async function handleAssociate(groupIds: string[]) {
    applyMockNdoGroupAssociations(descriptor.hash, groupIds);
    groups = getMockGroups();
    associateMessage = `Associated with ${groupIds.length} group${groupIds.length !== 1 ? 's' : ''}.`;
    setTimeout(() => {
      associateMessage = null;
    }, 4000);
  }
</script>

{#if showTransitionModal}
  <LifecycleTransitionModal
    {descriptor}
    candidateNdos={MOCK_NDOS}
    onclose={() => { showTransitionModal = false; }}
    onconfirm={async () => {}}
  />
{/if}

<AppShell
  {groups}
  activePath={`${base}/ui-kit/ndo-detail`}
  profileNickname={MOCK_LOBBY_PROFILE.nickname}
  browseHref={`${base}/ui-kit/browse`}
  groupHref={(id) => `${base}/ui-kit/group?id=${id}`}
  onprofileclick={() => {}}
>
  {#if associateMessage}
    <div class="border-b border-emerald-200 bg-emerald-50 px-6 py-2 text-sm text-emerald-800">
      {associateMessage}
    </div>
  {/if}

  <NdoDetailLayout
    {descriptor}
    initiatorName={initiatorName}
    isInitiator={true}
    {joined}
    onjoin={() => {
      joined = true;
    }}
    {groups}
    {associatedGroupIds}
    onassociate={handleAssociate}
    ontransitionclick={() => { showTransitionModal = true; }}
    transitionHistory={[
      {
        from_stage: 'Stable',
        to_stage: 'Active',
        agent: MOCK_LOBBY_PROFILE.nickname,
        timestamp: 1711000000000000,
        event_hash: 'uhC0keventHashExample001'
      }
    ]}
    license={licenses[descriptor.hash] ?? null}
    licenseHistory={licenseHistory[descriptor.hash] ?? []}
    steward={stewards[descriptor.hash] ?? null}
    grants={grants[descriptor.hash] ?? []}
    agentKey={MOCK_AGENT_KEYS.lynn}
    agentName={MOCK_AGENT_NAMES.lynn}
    onbindlicense={bindHere}
    onrelicense={relicenseHere}
    ondesignate={designateHere}
    onsigngrant={signHere}
  />
</AppShell>
