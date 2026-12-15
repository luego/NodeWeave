<script lang="ts">
  import { ChevronRight, X } from '@lucide/svelte'
  import { categoryIcons } from '../node-library/icons'
  import { demos, type Demo } from './demos'

  let { open }: { open: (demo: Demo) => void } = $props()
  let dialog: HTMLDialogElement
  export function show() { dialog.showModal() }
</script>

<dialog bind:this={dialog} aria-labelledby="demo-heading">
  <div class="flex items-center justify-between">
    <h2 id="demo-heading">Open a demo</h2>
    <button class="icon" aria-label="Close" onclick={() => dialog.close()}><X/></button>
  </div>
  <p>Each demo opens in a new tab. Press Run to see the result, then try changing an input.</p>
  {#each demos as demo}
    {@const Icon = categoryIcons[demo.category]}
    <button class="demo" onclick={() => { dialog.close(); open(demo) }}>
      <Icon color={'var(--' + demo.category.toLowerCase() + ')'}/>
      <span><strong>{demo.name}</strong><small>{demo.description}</small></span>
      <ChevronRight class="ml-auto"/>
    </button>
  {/each}
</dialog>

<style>
  dialog { width: min(460px, 94vw) }
  p { margin: 8px 0 16px }
  .demo { width: 100%; text-align: left; padding: 12px 8px; border-top: var(--line); gap: 14px }
  .demo :global(svg:first-child) { width: 20px; height: 20px }
  strong { font-weight: 600 }
  small { display: block; color: var(--muted); font-size: 12px; margin-top: 2px }
</style>
