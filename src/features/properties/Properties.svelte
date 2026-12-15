<script lang="ts">
  import { SlidersHorizontal, SquareDashedMousePointer, Copy, Trash2 } from '@lucide/svelte'
  import type { GraphNode, Point, Value } from '../../models/node'

  let { selection, edgeCount, copy, remove, update }: {
    selection: GraphNode[]
    edgeCount: number
    copy: () => void
    remove: () => void
    update: (node: GraphNode) => void
  } = $props()
  const node = $derived(selection[0])

  function configure(value: Value | null) {
    update({ ...node, data: { ...node.data, value } })
  }

  function move(axis: keyof Point, input: HTMLInputElement) {
    if (Number.isFinite(input.valueAsNumber)) {
      update({ ...node, position: { ...node.position, [axis]: input.valueAsNumber } })
    } else input.value = String(node.position[axis])
  }
</script>

<aside class="properties" aria-label="Properties">
  <h2 class="heading"><SlidersHorizontal/>Properties</h2>
  {#if !selection.length && !edgeCount}
    <div class="empty flex flex-col items-center text-center">
      <SquareDashedMousePointer size={36} strokeWidth={1.25}/>
      <h3>No selection</h3>
      <p>Select a node or connection.</p>
    </div>
  {:else}
    <div class="fields">
      {#if edgeCount}
        <h3>{edgeCount} {edgeCount === 1 ? 'connection' : 'connections'} selected</h3>
        {#if selection.length}<p>{selection.length} {selection.length === 1 ? 'node' : 'nodes'} selected</p>{/if}
      {:else if selection.length === 1}
        {#key node.id}
          <h3>{node.data.kind}</h3>
          {#if node.data.kind === 'Number'}
            <label>Value<input type="number" step="any" required defaultValue={String(node.data.value ?? '')}
              aria-invalid={node.data.value == null}
              oninput={event => {
                const number = event.currentTarget.valueAsNumber
                configure(Number.isFinite(number) ? number : null)
              }}/></label>
            {#if node.data.value == null}<span class="warning">Enter a finite number.</span>{/if}
          {:else if node.data.kind === 'String'}
            <label>Value<textarea rows="2" value={String(node.data.value ?? '')}
              oninput={event => configure(event.currentTarget.value)}></textarea></label>
          {:else if node.data.kind === 'Boolean'}
            <label>Value<select value={String(node.data.value)} onchange={event => configure(event.currentTarget.value === 'true')}>
              <option value="true">true</option>
              <option value="false">false</option>
            </select></label>
          {/if}
          <label>Label<input value={node.data.label} maxlength="80" placeholder={node.data.kind}
            oninput={event => update({ ...node, data: { ...node.data, label: event.currentTarget.value } })}/></label>
          <label>Notes<textarea value={node.data.notes} rows="3" maxlength="500" placeholder="Add a note…"
            oninput={event => update({ ...node, data: { ...node.data, notes: event.currentTarget.value } })}></textarea></label>
          <fieldset><legend>Position</legend>
            <div class="flex gap-3">
              {#each ['x', 'y'] as axis}
                <label>{axis.toUpperCase()}<input type="number" step="any"
                  value={Number(node.position[axis as keyof Point].toFixed(2))}
                  onchange={event => move(axis as keyof Point, event.currentTarget)}/></label>
              {/each}
            </div>
          </fieldset>
        {/key}
      {:else}
        <h3>{selection.length} nodes selected</h3>
      {/if}
      <div class="flex gap-2">
        {#if selection.length}<button onclick={copy}><Copy/>Duplicate</button>{/if}
        <button onclick={remove}><Trash2/>Delete</button>
      </div>
    </div>
  {/if}
</aside>

<style>
  .fields { padding: 0 15px; display: grid; gap: 16px; font-size: 12px }
  label, legend { color: var(--muted) }
  legend { margin-bottom: 6px }
  .warning { color: var(--error); margin-top: -12px }
  input, textarea, select {
    display: block; margin-top: 5px; width: 100%; border-radius: 4px; padding: 7px;
    background: var(--chrome); border: 1px solid var(--border); color: var(--text); font-size: 13px;
  }
  textarea { resize: vertical }
  button { border: 1px solid var(--border); padding: 6px; gap: 5px }
  button:last-child { color: var(--error) }
</style>
