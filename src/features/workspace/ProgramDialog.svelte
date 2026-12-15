<script module lang="ts">
  export type Action = 'New Program' | 'Rename Program' | 'Duplicate Program' | 'Delete Program' | 'Clear Canvas'
</script>

<script lang="ts">
  import { tick } from 'svelte'
  import { withSuffix, type Program } from './programs'

  let { programs, confirm }: {
    programs: Program[]
    confirm: (action: Action, name: string) => void
  } = $props()
  let dialog: HTMLDialogElement
  let input = $state<HTMLInputElement>()
  let action = $state<Action>('New Program')
  let name = $state('')
  const destructive = $derived(action === 'Delete Program' || action === 'Clear Canvas')
  let original = $state('')
  const taken = $derived(programs.some(p =>
    p.name !== original && p.name.toLowerCase() === name.trim().toLowerCase()))

  export async function show(command: Action, current = '') {
    action = command
    original = action === 'Rename Program' ? current : ''
    name = current
    if (action === 'New Program' || action === 'Duplicate Program') {
      const suggest = (suffix: string) => current ? withSuffix(current, ' copy' + suffix) : 'Untitled' + suffix
      name = suggest('')
      let i = 2
      while (taken) name = suggest(' ' + i++)
    }
    await tick()
    dialog.showModal()
    if (!destructive) input?.select()
  }
</script>

<dialog bind:this={dialog} aria-labelledby="command">
  <form onsubmit={event => {
    event.preventDefault()
    if (!destructive && (!name.trim() || taken)) return
    dialog.close()
    confirm(action, name.trim())
  }}>
    <h2 id="command">{action}</h2>
    {#if action === 'Delete Program'}
      <p>Delete “{name}” and its history? This cannot be undone.</p>
    {:else if action === 'Clear Canvas'}
      <p>Remove all nodes and connections from “{name}”? You can undo this during this session.</p>
    {:else}
      <label>Program name<input bind:this={input} bind:value={name} required maxlength="80"/></label>
      {#if taken}<span>Choose an unused name.</span>{/if}
    {/if}
    <div class="actions flex justify-end gap-2">
      <button type="button" onclick={() => dialog.close()}>Cancel</button>
      <button class:danger={destructive} class:primary={!destructive} disabled={!destructive && (!name.trim() || taken)}>{action}</button>
    </div>
  </form>
</dialog>

<style>
  label, input { display: block; margin-top: 12px }
  input { padding: 8px; background: var(--chrome); border: var(--line); border-radius: 4px }
  p { overflow-wrap: anywhere }
  span { color: var(--accent) }
  .actions .danger { background: #983e32; color: white }
  .actions .danger:hover { background: #ad4739 }
  .actions button:disabled { background: var(--chrome); color: var(--muted) }
</style>
