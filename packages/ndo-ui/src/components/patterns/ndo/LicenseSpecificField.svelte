<script lang="ts">
  import type { LicenseKind } from '../../../domain/types.js';
  import { concreteLicenses, CUSTOM_LICENSE_HELP } from '../../../domain/license.js';

  interface Props {
    kind: LicenseKind;
    /** SPDX id for a listed license, or the name typed for Custom. */
    value?: string | null;
    inputId?: string;
    onchange?: (value: string) => void;
  }

  let { kind, value = null, inputId = 'license-specific', onchange }: Props = $props();

  const options = $derived(concreteLicenses(kind));
  const selected = $derived(value?.trim() || options[0]?.spdxId || '');
</script>

{#if kind === 'Custom'}
  <label class="mt-3 block text-xs font-medium text-gray-600" for={inputId}>License name</label>
  <input
    id={inputId}
    class="mt-1 w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
    placeholder="Artistic-2.0 or LicenseRef-MyLab-1.0"
    value={value ?? ''}
    oninput={(event) => onchange?.(event.currentTarget.value)}
  />
  <p class="mt-1 text-xs text-gray-500">{CUSTOM_LICENSE_HELP}</p>
{:else if options.length > 1}
  <label class="mt-3 block text-xs font-medium text-gray-600" for={inputId}>Which license</label>
  <select
    id={inputId}
    class="mt-1 w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800"
    value={selected}
    onchange={(event) => onchange?.(event.currentTarget.value)}
  >
    {#each options as option (option.spdxId)}
      <option value={option.spdxId}>{option.label} ({option.spdxId})</option>
    {/each}
  </select>
{:else if options.length === 1}
  <p class="mt-2 text-xs text-gray-600">
    {options[0].label}
    <span class="font-mono text-gray-500">({options[0].spdxId})</span>
  </p>
{/if}
