<script lang="ts">
  import { Terminal, Clock3, ChevronDown, Circle, CircleCheck, TriangleAlert, LocateFixed } from '@lucide/svelte'
  import type { GraphNode } from '../../models/node'
  import type { GraphEdge } from '../../models/connection'
  import { formatValue, type Run } from './run'

  let { run, nodes, edges, hide, locate }: {
    run: Run | undefined
    nodes: GraphNode[]
    edges: GraphEdge[]
    hide: () => void
    locate: (id: string) => void
  } = $props()

  const result = $derived(run?.result)
  const indices = $derived(new Map(nodes.map((node, index) => [node.id, index + 1])))
  const failedNode = $derived(result && !result.ok ? nodes.find(n => n.id === result.error.nodeId) : undefined)
  const outputs = $derived.by(() => {
    if (!result?.ok) return []
    const displays = nodes.filter(n => n.data.kind === 'Display Result')
    const sources = new Set(edges.map(edge => edge.source))
    const terminals = displays.length ? displays : nodes.filter(n => !sources.has(n.id))
    return terminals.map(node => {
      const values = result.results.get(node.id)!
      const value = node.data.kind === 'Display Result' ? values.inputs.value : values.outputs.out
      return { node, value }
    })
  })
</script>

<section class="output flex flex-col" aria-label="Output">
  <div class="flex items-center">
    <h2 class="tab"><Terminal/>Output</h2>
    <span class="ml-auto flex items-center gap-2" role="status" class:success={result?.ok} class:failure={result && !result.ok}>
      {#if !result}<Circle size={9}/>Idle
      {:else if result.ok}<CircleCheck size={14}/>Completed
      {:else}<TriangleAlert size={14}/>Failed{/if}
    </span>
    <span class="divider"></span><Clock3 size={14}/>
    <span class="mx-2">{run ? run.duration.toFixed(2) : '—'} ms</span>
    <button class="icon" aria-label="Hide output" onclick={hide}><ChevronDown/></button>
  </div>
  <section class="overflow-auto" aria-live="polite">
    {#if !result}
      <p><span>›</span> No output yet</p>
    {:else if !result.ok}
      <div class="error" role="alert">
        <strong class="failure">{result.phase === 'validation' ? 'Validation error' : 'Runtime error'}</strong>
        {#if failedNode}{@render nodeLink(failedNode)}{/if}
        <div>{result.error.message}</div>
      </div>
    {:else}
      {#each outputs as { node, value } (node.id)}
        <div class="row">
          {@render nodeLink(node)}
          <code>{formatValue(value)}</code>
        </div>
      {/each}
    {/if}
  </section>
</section>

{#snippet nodeLink(node: GraphNode)}
  <button class="locate" title="Show node on canvas" onclick={() => locate(node.id)}>
    <LocateFixed/><span class="truncate">{node.data.label.trim() || node.data.kind}</span>
    <small>#{indices.get(node.id)}</small>
  </button>
{/snippet}

<style>
  .success, code { color: var(--output) }
  .failure { color: var(--error) }
  .row { padding: 6px 12px; display: flex; gap: 12px; align-items: baseline; border-bottom: var(--line) }
  .locate { flex-shrink: 0; max-width: 48%; padding: 5px 6px; color: var(--text); display: inline-flex; vertical-align: middle }
  small { color: var(--muted); font-size: 11px }
  code { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 13px; min-width: 0 }
  .error { padding: 7px 17px; color: var(--text); overflow-wrap: anywhere }
  .error strong { margin-right: 8px }
</style>
