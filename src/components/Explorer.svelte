<script lang="ts">
  import { ChevronRight, FileCode2, Blocks, Plus, Search } from '@lucide/svelte'
  import { searchLibrary, type Kind } from '../models/node'
  import { categoryIcons } from '../features/node-library/icons'

  import type { Workspace } from '../features/workspace/programs'

  let { hidden, add, workspace, create, open }: {
    hidden: boolean
    add: (kind: Kind) => void
    workspace: Workspace
    create: () => void
    open: (id: string) => void
  } = $props()
  let manager: HTMLDetailsElement
  export function focusPrograms() {
    manager.open = true
    const current = manager.querySelector<HTMLButtonElement>('button[aria-current=true]')
    const target = current ?? manager.querySelector('button')
    target?.focus()
  }
  let search: HTMLInputElement
  export function focusSearch() { search.focus() }
  let query = $state('')
  let results = $derived(searchLibrary(query))
  let expanded = $state(new Set<string>(['Input']))

  function toggle(name: string) {
    const next = new Set(expanded)
    if (next.has(name)) next.delete(name)
    else next.add(name)
    expanded = next
  }
</script>

<aside {hidden} class="explorer" aria-label="Explorer">
  <details bind:this={manager} open class="programs">
    <summary class="heading"><ChevronRight class="arrow" size={14}/> Programs</summary>
    <div class="program-list">
      {#each workspace.programs as program (program.id)}
        <button aria-current={program.id === workspace.active} title={program.name}
          onclick={() => open(program.id)}><FileCode2/><span class="truncate">{program.name}</span></button>
      {:else}
        <p class="empty text-center">No programs yet</p>
      {/each}
    </div>
  </details>
  <button class="add icon" onclick={create} title="New program" aria-label="New program"><Plus/></button>
  <h2 class="heading"><Blocks/> Node library</h2>
  <label class="search flex items-center gap-2"><Search size={15}/><input bind:this={search} type="search" bind:value={query} placeholder="Search nodes…" aria-label="Search nodes"/></label>
  {#each results as { category, items } (category)}
    {@const Icon = categoryIcons[category]}
    {@const open = !!query.trim() || expanded.has(category)}
    <div class="category" style:--color={'var(--' + category.toLowerCase() + ')'}>
      {#snippet title()}
        <Icon size={17} color="var(--color)"/>{category}
        <span class="ml-auto text-xs">{items.length}</span>
      {/snippet}
      {#if query.trim()}
        <h3 class="group-title">{@render title()}</h3>
      {:else}
        <button class="group-title" aria-expanded={open} onclick={() => toggle(category)}>
          <ChevronRight size={14} class="arrow"/>{@render title()}
        </button>
      {/if}
      {#if open}
        {#each items as kind}
          <button disabled={!workspace.active} class="library-item" aria-label={'Add ' + kind} onclick={() => add(kind)}>
            {kind}<Plus class="ml-auto"/>
          </button>
        {/each}
      {/if}
    </div>
  {:else}
    <p class="empty p-5" role="status">No matching nodes</p>
  {/each}
</aside>
