<script lang="ts">
  import { PanelLeft, PanelBottom, PanelRight, Play, RotateCcw, House, SlidersHorizontal,
    SquareDashedMousePointer, Terminal, ChevronDown, Check, X, Keyboard, BookOpen,
    Circle, Clock3, HardDrive, Workflow, Cable, CircleHelp } from '@lucide/svelte'
  import Explorer from './components/Explorer.svelte'
  import { initialLayout, panels, toggle, type Panel } from './features/workspace/layout'

  const icons = { Explorer: PanelLeft, Output: PanelBottom, Properties: PanelRight }
  let width = $state(window.innerWidth)
  let layout = $state(initialLayout(window.innerWidth))
  let menu = $state('')
  let nav: HTMLElement
  let dialog: HTMLDialogElement
  let help = $state('')

  function closeMenu() {
    if (menu) {
      nav.querySelector<HTMLButtonElement>('button[aria-expanded="true"]')?.focus()
      menu = ''
    }
  }

  function change(panel: Panel) {
    layout = toggle(layout, panel, width)
    closeMenu()
  }

  function show(title: string) {
    closeMenu()
    help = title
    dialog.showModal()
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape') closeMenu()
    if (dialog.open || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === '?') show('Keyboard shortcuts')
    const panel = panels.find(p => p[0].toLowerCase() === event.key.toLowerCase())
    if (panel) change(panel)
  }

  function resize() {
    const next = window.innerWidth
    if ([760, 1040].some(limit => (width < limit) !== (next < limit))) {
      layout = { ...initialLayout(next), Output: layout.Output }
    }
    width = next
  }
</script>

<svelte:window onkeydown={keydown} onresize={resize}
  onclick={event => { if (!nav.contains(event.target as Node)) menu = '' }}
  onfocusin={event => { if (!nav.contains(event.target as Node)) menu = '' }}/>

<header class="flex items-center">
  <div class="brand flex items-center gap-2"><img src="/mark.svg" alt="" width="25"/>NodeWeave</div>
  <nav bind:this={nav} class="flex" aria-label="Application">
    <button disabled>File</button><button disabled>Edit</button>
    {#each ['View', 'Help'] as name}
      <div class="relative">
        <button aria-expanded={menu === name} onclick={() => menu = menu === name ? '' : name}>{name}</button>
        {#if menu === name}
          <div class="dropdown">
            {#if name === 'View'}
              {#each panels as panel}
                <button aria-pressed={layout[panel]} onclick={() => change(panel)}>
                  <Check class={layout[panel] ? '' : 'invisible'}/>{panel}<kbd>{panel[0]}</kbd>
                </button>
              {/each}
              <button onclick={() => { layout = initialLayout(width); closeMenu() }}>Reset layout</button>
            {:else}
              <button onclick={() => show('Workspace guide')}><BookOpen/>Workspace guide</button>
              <button onclick={() => show('Keyboard shortcuts')}><Keyboard/>Keyboard shortcuts</button>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </nav>
  <div class="ml-auto flex items-center gap-1">
    {#each panels as panel}
      {@const Icon = icons[panel]}
      <button class="icon" aria-label={'Toggle ' + panel} title={'Toggle ' + panel + ' (' + panel[0] + ')'}
        aria-pressed={layout[panel]} onclick={() => change(panel)}><Icon/></button>
    {/each}
    <span class="divider"></span>
    <button class="run" disabled aria-label="Run Program"><Play size={14} fill="currentColor"/>Run</button>
    <button class="icon" disabled aria-label="Reset Execution"><RotateCcw/></button>
  </div>
</header>

<div class="workspace flex min-h-0">
  <Explorer hidden={!layout.Explorer}/>
  <main class="flex min-w-0 flex-1 flex-col">
    <div class="tabs"><div class="tab"><House/>Welcome</div></div>
    <section class="canvas" aria-label="Welcome">
      <div class="welcome flex flex-col items-center text-center">
        <img src="/weave.svg" alt=""/>
        <h1>Welcome to NodeWeave</h1>
        <p>A visual programming workspace for connecting nodes and building programs.</p>
        <div class="actions flex flex-wrap justify-center gap-3">
          <button class="primary" onclick={() => show('Workspace guide')}><BookOpen/>Workspace guide</button>
          <button onclick={() => show('Keyboard shortcuts')}><Keyboard/>Keyboard shortcuts</button>
        </div>
      </div>
    </section>
    {#if layout.Output}
      <section class="output" aria-label="Output">
        <div class="flex items-center">
          <h2 class="tab"><Terminal/>Output</h2>
          <span class="ml-auto flex items-center gap-2"><Circle size={9}/>Idle</span>
          <span class="divider"></span><Clock3 size={14}/> <span class="mx-2">— ms</span>
          <button class="icon" aria-label="Hide output" onclick={() => change('Output')}><ChevronDown/></button>
        </div>
        <p><span>›</span> No output yet</p>
      </section>
    {/if}
  </main>
  {#if layout.Properties}
    <aside class="properties" aria-label="Properties">
      <h2 class="heading"><SlidersHorizontal/>Properties</h2>
      <div class="empty flex flex-col items-center text-center">
        <SquareDashedMousePointer size={36} strokeWidth={1.25}/>
        <h3>No selection</h3>
        <p>Node properties will appear here.</p>
      </div>
    </aside>
  {/if}
</div>

<footer class="flex items-center gap-2">
  <HardDrive/> Local workspace
  <span class="ml-auto"></span><Workflow/> 0 nodes <span class="divider"></span><Cable/> 0 connections
  <button class="icon" aria-label="Workspace guide" onclick={() => show('Workspace guide')}><CircleHelp/></button>
</footer>

<dialog bind:this={dialog} aria-labelledby="help-title">
  <div class="flex items-center justify-between">
    <h2 id="help-title">{help}</h2>
    <button class="icon" aria-label="Close" onclick={() => dialog.close()}><X/></button>
  </div>
  {#if help === 'Workspace guide'}
    <p>This preview lets you explore the layout. Creating, editing and running programs are not available yet.</p>
    <p>Expand a category in the node library to see planned operations. Use View or the panel icons to show and hide the explorer, output and properties.</p>
  {:else}
    {#each panels as panel}<p class="flex">Toggle {panel}<kbd>{panel[0]}</kbd></p>{/each}
    <p class="flex">Keyboard shortcuts<kbd>?</kbd></p>
    <p class="flex">Close menu or dialog<kbd>Esc</kbd></p>
  {/if}
</dialog>
