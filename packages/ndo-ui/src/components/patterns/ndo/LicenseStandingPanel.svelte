<script lang="ts">
  import type {
    LegalStewardRef,
    LegalStewardRole,
    LicenseBinding,
    LicenseHistoryEntry,
    LicenseKind,
    SettlementDestination,
    StewardshipGrant
  } from '../../../domain/types.js';
  import {
    canBind,
    canRelicense,
    defaultConcreteId,
    grantTermsHash,
    licenseDisplay,
    licenseAttaches,
    licenseKindOrder,
    licenseLabel,
    relicensingFreezeReason,
    suggestedLicenseKind,
    settlementLabel,
    stewardLabel
  } from '../../../domain/license.js';
  import { formatTimestamp } from '../../../domain/format.js';
  import { getComingNext, LICENSE_LATER_IDS } from '../../../domain/coming-next.js';
  import LicenseSpecificField from './LicenseSpecificField.svelte';
  import ComingNextPopup from '../../primitives/ComingNextPopup.svelte';
  import Modal from '../../primitives/Modal.svelte';
  import NdoButton from '../../primitives/NdoButton.svelte';
  import SoonBadge from '../../primitives/SoonBadge.svelte';

  interface DesignateInput {
    stewards: LegalStewardRef;
    can_initiate: boolean;
    can_hold_standing: boolean;
    receive_funds_destination: SettlementDestination;
  }

  interface Props {
    nature?: string | null;
    regime?: string | null;
    ndoHash?: string | null;
    binding?: LicenseBinding | null;
    history?: LicenseHistoryEntry[];
    steward?: LegalStewardRole | null;
    grants?: StewardshipGrant[];
    agentKey?: string | null;
    agentName?: string | null;
    onbind?: (kind: LicenseKind, customName: string | null) => void | Promise<void>;
    onrelicense?: (kind: LicenseKind, customName: string | null) => void | Promise<void>;
    ondesignate?: (input: DesignateInput) => void | Promise<void>;
    onsigngrant?: () => void | Promise<void>;
  }

  let {
    nature = null,
    regime = null,
    ndoHash = null,
    binding = null,
    history = [],
    steward = null,
    grants = [],
    agentKey = null,
    agentName = null,
    onbind,
    onrelicense,
    ondesignate,
    onsigngrant
  }: Props = $props();

  let soonId = $state<string | null>(null);
  let dialog = $state<'bind' | 'open' | null>(null);
  let selected = $state<LicenseKind>('Permissive');
  let specificId = $state('');
  let formError = $state<string | null>(null);
  let actionError = $state<string | null>(null);

  let stewardMode = $state<'Custodian' | 'NamedRepresentative' | 'Dual'>('Custodian');
  let orgName = $state('');
  let representative = $state('');
  let destKind = $state<'NdoTreasury' | 'Agent' | 'External'>('NdoTreasury');
  let externalRef = $state('');
  let canInitiate = $state(true);
  let canHoldStanding = $state(true);

  const digital = $derived(licenseAttaches(nature));
  const freeze = $derived(binding ? relicensingFreezeReason(binding.kind, regime) : null);
  const isBinder = $derived(Boolean(binding && agentKey && binding.bound_by === agentKey));
  const showGrant = $derived(digital && (regime === 'Commons' || regime === 'Nondominium'));

  const kindChoices = $derived(
    licenseKindOrder(nature, regime).map((kind) => {
      const check =
        dialog === 'open' && binding
          ? canRelicense(binding.kind, kind, nature, regime)
          : canBind(nature, regime, kind);
      return { kind, ...check };
    })
  );

  const chosen = $derived(kindChoices.find((choice) => choice.kind === selected) ?? null);

  $effect(() => {
    if (!steward) return;
    stewardMode = steward.stewards.kind;
    if (steward.stewards.kind === 'Custodian') {
      orgName = steward.stewards.org_name;
      representative = '';
    } else if (steward.stewards.kind === 'NamedRepresentative') {
      orgName = '';
      representative = steward.stewards.agent;
    } else {
      orgName = steward.stewards.custodian_org;
      representative = steward.stewards.representative;
    }
    destKind = steward.receive_funds_destination.kind;
    externalRef =
      steward.receive_funds_destination.kind === 'External'
        ? steward.receive_funds_destination.reference
        : '';
    canInitiate = steward.can_initiate;
    canHoldStanding = steward.can_hold_standing;
  });

  function openDialog(mode: 'bind' | 'open') {
    dialog = mode;
    formError = null;
    const allowed = (kind: LicenseKind) =>
      mode === 'open' && binding
        ? canRelicense(binding.kind, kind, nature, regime).ok
        : canBind(nature, regime, kind).ok;
    const preferred = mode === 'bind' ? suggestedLicenseKind(nature, regime) : null;
    const first =
      (preferred && allowed(preferred) ? preferred : null) ??
      licenseKindOrder(nature, regime).find(allowed);
    selected = first ?? 'Permissive';
    specificId = defaultConcreteId(selected) ?? '';
  }

  async function confirmDialog() {
    formError = null;
    if (!chosen?.ok) {
      formError = chosen?.reason ?? 'That license is not available.';
      return;
    }
    if (selected === 'Custom' && !specificId.trim()) {
      formError = 'Name the custom license.';
      return;
    }
    const named = specificId.trim() || defaultConcreteId(selected);
    try {
      if (dialog === 'bind') await onbind?.(selected, named);
      if (dialog === 'open') await onrelicense?.(selected, named);
      dialog = null;
      actionError = null;
    } catch (error) {
      formError = error instanceof Error ? error.message : 'Could not save the license.';
    }
  }

  function buildSteward(): DesignateInput | string {
    const org = orgName.trim();
    const rep = representative.trim();
    let stewards: LegalStewardRef;
    if (stewardMode === 'Custodian') {
      if (!org) return 'Name the custodian organisation.';
      stewards = { kind: 'Custodian', org_name: org, agent: null };
    } else if (stewardMode === 'NamedRepresentative') {
      if (!rep) return 'Name the representative.';
      stewards = { kind: 'NamedRepresentative', agent: rep };
    } else {
      if (!org || !rep) return 'Name both the custodian organisation and the representative.';
      stewards = {
        kind: 'Dual',
        custodian_org: org,
        custodian_agent: null,
        representative: rep
      };
    }
    let receive_funds_destination: SettlementDestination;
    if (destKind === 'Agent') {
      if (!agentKey) return 'No agent key is available for the wallet.';
      receive_funds_destination = { kind: 'Agent', agent: agentKey };
    } else if (destKind === 'External') {
      if (!externalRef.trim()) return 'Name the external account.';
      receive_funds_destination = { kind: 'External', reference: externalRef.trim() };
    } else {
      if (!ndoHash) return 'This NDO has no identity hash for a treasury.';
      receive_funds_destination = { kind: 'NdoTreasury', ndo_hash: ndoHash };
    }
    return {
      stewards,
      can_initiate: canInitiate,
      can_hold_standing: canHoldStanding,
      receive_funds_destination
    };
  }

  async function saveSteward() {
    const built = buildSteward();
    if (typeof built === 'string') {
      actionError = built;
      return;
    }
    try {
      await ondesignate?.(built);
      actionError = null;
    } catch (error) {
      actionError = error instanceof Error ? error.message : 'Could not save the steward.';
    }
  }

  async function signGrant() {
    if (!steward) {
      actionError = 'Designate a legal steward and a settlement destination before signing a grant.';
      return;
    }
    try {
      await onsigngrant?.();
      actionError = null;
    } catch (error) {
      actionError = error instanceof Error ? error.message : 'Could not sign the grant.';
    }
  }

  function exportEvidence() {
    const payload = {
      ndo_identity_hash: ndoHash,
      signed_contributions: [],
      hard_links: [],
      stewardship_grants: grants,
      legal_steward: steward,
      license_binding: binding,
      settlement_destinations: steward ? [steward.receive_funds_destination] : [],
      legal_enforceability_verified: false
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ovn-evidence-${ndoHash ?? 'ndo'}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }
</script>

{#if soonId}
  <ComingNextPopup featureId={soonId} onclose={() => (soonId = null)} />
{/if}

{#if dialog}
  <Modal
    title={dialog === 'bind' ? 'Bind a license' : 'Open the license'}
    subtitle={dialog === 'bind'
      ? 'A license relates to the property regime. Opening later is allowed. Closing is not.'
      : 'Only a move toward a more open license is accepted.'}
    onclose={() => (dialog = null)}
  >
    {#snippet children()}
      <ul class="space-y-2">
        {#each kindChoices as choice (choice.kind)}
          <li>
            <label class="flex items-start gap-2 text-sm {choice.ok ? 'text-gray-800' : 'text-gray-400'}">
              <input
                type="radio"
                name="license-kind"
                value={choice.kind}
                checked={selected === choice.kind}
                disabled={!choice.ok}
                data-testid="license-kind-option"
                data-kind={choice.kind}
                data-ok={choice.ok ? 'yes' : 'no'}
                onchange={() => {
                  selected = choice.kind;
                  specificId = defaultConcreteId(choice.kind) ?? '';
                }}
              />
              <span>
                <span class="font-medium">{licenseLabel(choice.kind)}</span>
                {#if !choice.ok && choice.reason}
                  <span class="mt-0.5 block text-xs">{choice.reason}</span>
                {:else if choice.advisory.length}
                  <span class="mt-0.5 block text-xs text-amber-700">{choice.advisory[0]}</span>
                {/if}
              </span>
            </label>
          </li>
        {/each}
      </ul>
      {#if chosen?.ok}
        <LicenseSpecificField
          kind={selected}
          value={specificId}
          inputId="license-custom-name"
          onchange={(value) => (specificId = value)}
        />
      {/if}
      {#if formError}
        <p class="mt-3 text-sm text-red-700">{formError}</p>
      {/if}
    {/snippet}
    {#snippet footer()}
      <NdoButton variant="ghost" class="px-3 py-1.5 text-xs" onclick={() => (dialog = null)}>
        Cancel
      </NdoButton>
      <NdoButton class="px-3 py-1.5 text-xs" onclick={confirmDialog}>Save license</NdoButton>
    {/snippet}
  </Modal>
{/if}

{#snippet laterList()}
  <div class="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-4">
    <p class="text-xs font-semibold tracking-wide text-gray-500 uppercase">Later</p>
    <ul class="mt-2 space-y-1">
      {#each LICENSE_LATER_IDS as id (id)}
        <li>
          <button
            type="button"
            class="flex items-center gap-2 text-left text-sm text-gray-700 hover:text-gray-900"
            title={getComingNext(id)?.tooltip}
            data-testid="license-later"
            data-later={id}
            onclick={() => (soonId = id)}
          >
            {getComingNext(id)?.title}
            <SoonBadge />
          </button>
        </li>
      {/each}
    </ul>
  </div>
{/snippet}

{#if digital}
<section
  class="mx-6 mt-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm"
  data-testid="license-standing-panel"
>
  <h2 class="text-sm font-semibold text-gray-900">License and standing</h2>

    {#if !binding}
      <p class="mt-2 text-sm text-gray-600">No license is bound.</p>
      {#if onbind}
        <div class="mt-3">
          <NdoButton
            class="px-3 py-1.5 text-xs"
            testid="bind-license"
            onclick={() => openDialog('bind')}
          >
            Bind a license
          </NdoButton>
        </div>
      {/if}
    {:else}
      <dl class="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-xs font-semibold tracking-wide text-gray-400 uppercase">License</dt>
          <dd class="mt-1 font-medium text-gray-800" data-testid="license-current">
            {licenseDisplay(binding.kind, binding.license_id, binding.custom_name)}
          </dd>
        </div>
        <div>
          <dt class="text-xs font-semibold tracking-wide text-gray-400 uppercase">Identity</dt>
          <dd class="mt-1 text-gray-700">
            {binding.license_id}
            <span class="text-gray-400">·</span>
            {binding.license_version}
          </dd>
        </div>
        {#if binding.spdx_id}
          <div class="sm:col-span-2">
            <dt class="text-xs font-semibold tracking-wide text-gray-400 uppercase">SPDX</dt>
            <dd class="mt-1 font-mono text-xs text-gray-700">{binding.spdx_id}</dd>
            <p class="mt-1 text-xs text-gray-500">
              Repository metadata only. This is not an SPDX License List entry and not an OSI
              approval.
            </p>
          </div>
        {/if}
      </dl>
      {#if !binding.coverage_explicit}
        <p class="mt-3 text-xs text-gray-600" data-testid="license-coverage-note">
          Presence on the network is not coverage. This binding is not marked as intentional
          coverage.
        </p>
      {/if}

      <div class="mt-3">
        {#if freeze}
          <button
            type="button"
            data-testid="license-frozen"
            aria-disabled="true"
            title={freeze}
            class="cursor-not-allowed rounded border border-gray-200 bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-400"
          >
            🔒 License frozen
          </button>
          <p class="mt-2 text-xs text-gray-500">{freeze}</p>
        {:else if !isBinder}
          <p class="text-xs text-gray-500">Only the agent who bound this license may change it.</p>
        {:else if onrelicense}
          <NdoButton
            variant="ghost"
            class="border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
            testid="open-license"
            onclick={() => openDialog('open')}
          >
            Open the license →
          </NdoButton>
        {/if}
      </div>

      {#if history.length}
        <ul class="mt-4 space-y-1 text-xs text-gray-600">
          {#each history as entry, i (entry.at + '-' + i)}
            <li>
              {entry.from_label} → {entry.to_label}
              <span class="text-gray-400">· {entry.agent}</span>
              {#if formatTimestamp(entry.at)}
                <span class="text-gray-400">· {formatTimestamp(entry.at)}</span>
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    {/if}

    {#if showGrant}
      <div class="mt-5 border-t border-gray-100 pt-4">
        <h3 class="text-sm font-semibold text-gray-900">Legal steward</h3>
        <p class="mt-1 text-xs text-gray-500">
          Standing to represent this NDO. Separate from whoever holds the thing day to day. Funds
          go to the settlement destination, not to an operational custodian.
        </p>
        {#if steward}
          <p class="mt-2 text-sm text-gray-800" data-testid="steward-current">
            {stewardLabel(steward.stewards)}
            <span class="text-gray-400">·</span>
            {settlementLabel(steward.receive_funds_destination)}
          </p>
        {/if}
        {#if ondesignate}
          <div class="mt-3 grid gap-2 sm:grid-cols-2">
            <label class="text-xs text-gray-600">
              Who holds standing
              <select
                class="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800"
                bind:value={stewardMode}
              >
                <option value="Custodian">Custodian organisation</option>
                <option value="NamedRepresentative">Named representative</option>
                <option value="Dual">Both</option>
              </select>
            </label>
            {#if stewardMode !== 'NamedRepresentative'}
              <label class="text-xs text-gray-600">
                Organisation
                <input
                  class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  bind:value={orgName}
                  data-testid="steward-org"
                />
              </label>
            {/if}
            {#if stewardMode !== 'Custodian'}
              <label class="text-xs text-gray-600">
                Representative
                <input
                  class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  bind:value={representative}
                  data-testid="steward-representative"
                />
              </label>
            {/if}
            <label class="text-xs text-gray-600">
              Settlement destination
              <select
                class="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800"
                bind:value={destKind}
              >
                <option value="NdoTreasury">This NDO's treasury</option>
                <option value="Agent">My agent wallet</option>
                <option value="External">External account</option>
              </select>
            </label>
            {#if destKind === 'External'}
              <label class="text-xs text-gray-600 sm:col-span-2">
                Account reference
                <input
                  class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                  bind:value={externalRef}
                />
              </label>
            {/if}
          </div>
          <label class="mt-2 flex items-center gap-2 text-xs text-gray-700">
            <input type="checkbox" bind:checked={canInitiate} />
            Can initiate
          </label>
          <label class="mt-1 flex items-center gap-2 text-xs text-gray-700">
            <input type="checkbox" bind:checked={canHoldStanding} />
            Can hold standing
          </label>
          <div class="mt-3">
            <NdoButton variant="ghost" class="px-3 py-1.5 text-xs" onclick={saveSteward}>
              {steward ? 'Update steward' : 'Designate steward'}
            </NdoButton>
          </div>
        {/if}

        <h3 class="mt-4 text-sm font-semibold text-gray-900">Stewardship grant</h3>
        <p class="mt-1 text-xs text-gray-500">
          Terms {grantTermsHash()}. Signing records a grant in this session. It is not copyright
          co-ownership.
        </p>
        {#if grants.length}
          <ul class="mt-2 space-y-1 text-xs text-gray-600">
            {#each grants as grant, i (grant.signed_at + '-' + i)}
              <li>
                Signed by {grant.author}
                {#if formatTimestamp(grant.signed_at)}
                  <span class="text-gray-400">· {formatTimestamp(grant.signed_at)}</span>
                {/if}
              </li>
            {/each}
          </ul>
        {/if}
        {#if onsigngrant}
          <div class="mt-3">
            <NdoButton
              class="px-3 py-1.5 text-xs"
              disabled={!steward}
              testid="sign-grant"
              onclick={signGrant}
            >
              Sign stewardship grant
            </NdoButton>
            {#if !steward}
              <p class="mt-2 text-xs text-gray-500">
                Designate a legal steward and a settlement destination before signing a grant.
              </p>
            {/if}
          </div>
        {/if}
      </div>
    {/if}

    <div class="mt-5 border-t border-gray-100 pt-4">
      <NdoButton variant="ghost" class="px-3 py-1.5 text-xs" onclick={exportEvidence}>
        Export evidence
      </NdoButton>
      <p class="mt-2 text-xs text-amber-800" data-testid="evidence-unverified">
        Courtroom enforceability is unverified (REQ-OVN-LEGAL-01). This file is a counsel-ready
        bundle, not a legal opinion.
      </p>
    </div>

  {#if actionError}
    <p class="mt-3 text-sm text-red-700">{actionError}</p>
  {/if}

  <div class="mt-5">
    {@render laterList()}
  </div>
</section>
{:else}
  <div class="mx-6 mt-4" data-testid="license-later-only">
    {@render laterList()}
  </div>
{/if}
