<script lang="ts">
  import { Handle, Position, useSvelteFlowStore } from '@xyflow/svelte'
  import { categoryOf, type NodeData } from '../../models/node'
  import { ports } from '../../engine/nodes/ports'
  import { categoryIcons } from '../node-library/icons'
  import { getPortType } from './portTypes'
  import { getExecution } from '../execution/context'
  import { formatValue } from '../execution/run'
  import { size } from './edit'

  let { id, data, selected }: { id: string; data: NodeData; selected: boolean } = $props()
  const execution = getExecution()
  const result = $derived(execution())
  const failed = $derived(result && !result.ok && result.error.nodeId === id)
  const displayed = $derived(result?.ok && data.kind === 'Display Result'
    ? result.results.get(id)?.inputs.value : undefined)
  const resolve = getPortType()
  const store = useSvelteFlowStore()
  const pending = $derived(store.clickConnectStartHandle)
  const category = $derived(categoryOf(data.kind))
  const Icon = $derived(categoryIcons[category])
  const definition = $derived(ports[data.kind])
</script>

<div class="card" class:selected class:failed style:--color={'var(--' + category.toLowerCase() + ')'}
  style:width={size.width + 'px'} style:height={size.height + 'px'}>
  <div class="title flex items-center gap-2"><Icon size={16}/>{data.kind}</div>
  <strong class="truncate block">{data.label.trim() || data.kind}</strong>
  <small class="truncate block">{data.notes.trim() || category}</small>
  {#if category === 'Input'}
    <code class="value truncate">{data.value == null ? 'Unset' : formatValue(data.value)}</code>
  {:else if displayed !== undefined}
    <code class="value result truncate">{formatValue(displayed)}</code>
  {/if}
  {#each [definition.inputs, definition.outputs] as group, side}
    {#each group as port, index}
      {@const type = resolve(id, port.type)}
      {@const top = 111 + (index - (group.length - 1) / 2) * 24}
      {@const description = (side ? 'Output' : 'Input') + ' ' + port.label + ' · ' + type}
      <div class="port" class:pending={pending?.nodeId === id && pending.id === port.id} class:output-port={side === 1} style:top={top + 'px'} data-type={type}>
        {#if !side}<span>{port.label}</span>{/if}
        {type}
        <Handle id={port.id} type={side ? 'source' : 'target'}
          position={side ? Position.Right : Position.Left}
          aria-label={description} title={description}/>
      </div>
    {/each}
  {/each}
</div>

<style>
  .card {
    background: var(--panel); border: 1px solid var(--border); border-radius: 6px;
    position: relative; color: var(--text); text-align: left;
  }
  .title {
    background: color-mix(in srgb, var(--color) 16%, var(--chrome));
    height: 31px; color: var(--color); padding: 0 12px; font-weight: 600; font-size: 12px;
    border-radius: 5px 5px 0 0;
  }
  .selected { outline: 2px solid var(--highlight); outline-offset: 2px }
  .failed { outline: 2px solid var(--error); outline-offset: 2px }
  .value {
    position: absolute; top: 96px; left: 12px; right: 78px; padding: 5px 8px;
    background: var(--chrome); border-radius: 4px; font-size: 13px;
  }
  .result { left: 106px; right: 12px; color: var(--output); text-align: right }
  strong { margin: 4px 12px 0; font-size: 14px }
  small { margin: 0 12px; font-size: 12px; color: var(--muted) }
  .port {
    --type: var(--muted);
    color: var(--type); position: absolute; left: -1px; padding-left: 13px;
    transform: translateY(-50%); font-size: 11px; line-height: 20px;
  }
  .port span { color: var(--text); margin-right: 4px; font-weight: 550 }
  .output-port { right: -1px; left: auto; padding: 0 13px 0 0 }
  [data-type=Number] { --type: var(--secondary) }
  [data-type=String] { --type: var(--string) }
  [data-type=Boolean] { --type: var(--accent) }
  .port :global(.svelte-flow__handle) {
    width: 13px; height: 13px; border: 2px solid var(--type); background: var(--chrome);
    border-radius: 50%; cursor: crosshair;
  }
  .output-port :global(.svelte-flow__handle) { background: var(--type); border-color: var(--chrome) }
  .pending :global(.svelte-flow__handle), .port :global(.svelte-flow__handle:hover), .port :global(.connectingfrom),
  .port :global(.connectingto.valid) { outline: 2px solid var(--highlight); outline-offset: 2px }
  .port :global(.connectingto:not(.valid)) { outline: 2px solid var(--error) }
</style>
