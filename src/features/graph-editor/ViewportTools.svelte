<script lang="ts">
  import { useSvelteFlow, useSvelteFlowStore } from '@xyflow/svelte'
  import { Plus, Minus, Scan, Grid3x3 } from '@lucide/svelte'

  import { maxZoom, minZoom } from '../workspace/programs'

  let { zoom, empty, grid = $bindable() }: { zoom: number; empty: boolean; grid: boolean } = $props()
  const flow = useSvelteFlow()
  const store = useSvelteFlowStore()
  const padding = { x: '6%', top: 24, bottom: 64 } as const
  export function cancelClick() { store.clickConnectStartHandle = null }
  export function zoomIn() { void flow.zoomIn() }
  export function zoomOut() { void flow.zoomOut() }
  export function reset() { void flow.setViewport({ x: 0, y: 0, zoom: 1 }) }
  export function locate(id: string) { void flow.fitView({ nodes: [{ id }], maxZoom: 1.25, padding }) }
  export function fit() { void flow.fitView({ padding, maxZoom: 1.25 }) }
</script>

<div class="tools nodrag nopan nowheel flex items-center">
  <button aria-label="Zoom out" title="Zoom out" disabled={zoom <= minZoom} onclick={zoomOut}><Minus/></button>
  <button aria-label="Reset view" title="Reset view" onclick={reset}>{Math.round(zoom * 100)}%</button>
  <button aria-label="Zoom in" title="Zoom in" disabled={zoom >= maxZoom} onclick={zoomIn}><Plus/></button>
  <span class="divider"></span>
  <button aria-label="Fit view" title="Fit view" disabled={empty} onclick={fit}><Scan/></button>
  <button aria-label="Toggle grid" title="Toggle grid" aria-pressed={grid} onclick={() => grid = !grid}><Grid3x3/></button>
</div>

<style>
  .tools {
    position: absolute; left: 14px; bottom: 14px; z-index: 5; background: var(--panel);
    border: 1px solid var(--border); border-radius: 5px; padding: 3px;
  }
  button { padding: 7px; min-width: 30px; font-size: 12px; font-variant-numeric: tabular-nums }
  button[aria-pressed=true] { color: var(--highlight) }
  .divider { margin: 0 4px }
</style>
