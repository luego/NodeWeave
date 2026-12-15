<script lang="ts">
  import { TriangleAlert, PanelLeft, PanelBottom, PanelRight, Play, RotateCcw, FileCode2,
    Check, X, Keyboard, BookOpen,
    HardDrive, Workflow, Cable, CircleHelp } from '@lucide/svelte'
  import { onMount, tick, untrack } from 'svelte'
  import Explorer from './components/Explorer.svelte'
  import { initialLayout, panels, toggle, type Panel } from './features/workspace/layout'

  import { Background, ConnectionMode, SvelteFlow, type Node as FlowNode, type Edge, type Connection as FlowConnection } from '@xyflow/svelte'
  import type { GraphNode, Kind, NodeData } from './models/node'
  import { createNode, duplicate, insertionPoint, size } from './features/graph-editor/edit'
  import NodeCard from './features/graph-editor/NodeCard.svelte'
  import ViewportTools from './features/graph-editor/ViewportTools.svelte'
  import Properties from './features/properties/Properties.svelte'

  import { connectionRules } from './engine/validation/connections'
  import { withoutNodes, type GraphEdge } from './models/connection'
  import { setPortType } from './features/graph-editor/portTypes'

  import Output from './features/execution/Output.svelte'
  import { runProgram, type Run } from './features/execution/run'
  import { setExecution } from './features/execution/context'

  import { download, type Format } from './features/persistence/files'
  import { importJSON } from './features/persistence/document'
  import DemoDialog from './features/workspace/DemoDialog.svelte'
  import { openDemo, type Demo } from './features/workspace/demos'
  import ProgramDialog, { type Action } from './features/workspace/ProgramDialog.svelte'
  import { closeTab, createProgram, deleteProgram, editActive, EditHistory, graphOf, maxZoom, minZoom, openProgram,
    type Graph, type Workspace } from './features/workspace/programs'
  import { WorkspaceConflict, type SaveWorkspace } from './features/workspace/local'

  let { initial, save, restored, restoreError }: { initial: Workspace; save?: SaveWorkspace; restored: boolean; restoreError: string } = $props()
  let workspace = $state.raw(untrack(() => initial))
  const active = $derived(workspace.programs.find(p => p.id === workspace.active))
  const activeId = $derived(workspace.active)
  const histories = new Map<string, EditHistory>()
  const history = $derived(active && histories.get(active.id))
  function ensureHistoryFor(id: string | null) {
    if (id && !histories.has(id)) histories.set(id, new EditHistory())
  }
  untrack(() => ensureHistoryFor(workspace.active))
  let demoDialog: DemoDialog
  let command: ProgramDialog
  let tabs: HTMLElement
  let status = $state('Saving…')
  let revision = 0
  let conflict = $state(false)
  let picker: HTMLInputElement
  let importing: HTMLDialogElement
  let reader: FileReader | undefined
  let fileError: HTMLDialogElement
  let failure = $state('')
  let busy = $state('')

  onMount(() => {
    if (!restoreError) return
    failure = `Could not restore the workspace. ${restoreError} Saved data is unchanged. Export temporary edits as JSON before reloading.`
    fileError.showModal()
  })

  function chooseFile() {
    closeMenu()
    picker.click()
  }

  async function transfer(action: string, task: () => Promise<void>) {
    closeMenu()
    busy = action
    try {
      await task()
    } catch (error) {
      failure = error instanceof Error ? error.message : 'Check the file and try again.'
      fileError.showModal()
    } finally {
      busy = ''
    }
  }

  function importFile() {
    const file = picker.files?.[0]
    picker.value = ''
    if (!file) return
    void transfer('Importing JSON…', async () => {
      const source = new FileReader()
      reader = source
      importing.showModal()
      try {
        const contents = await new Promise<string | null>((resolve, reject) => {
          source.onload = () => resolve(String(source.result))
          source.onabort = () => resolve(null)
          source.onerror = () => reject(source.error)
          source.readAsText(file)
        })
        if (contents !== null) switchTo(importJSON(workspace, contents))
      } finally {
        reader = undefined
        importing.close()
      }
    })
  }

  function exportFile(format: Format) {
    const program = active
    if (program) void transfer('Exporting ' + format + '…', () => download(program, format))
  }

  $effect(() => {
    if (conflict) { status = 'Newer workspace elsewhere. Export edits, then reload.'; return }
    if (!save) { status = 'Local storage unavailable. Changes are temporary.'; return }
    if (restored && workspace === initial) { status = 'Saved locally'; return }
    const current = ++revision
    status = 'Saving…'
    save(workspace).then(
      () => { if (current === revision) status = 'Saved locally' },
      error => {
        if (error instanceof WorkspaceConflict) conflict = true
        else if (current === revision) status = 'Save failed. Changes are temporary.'
      },
    )
  })

  $effect(() => {
    if (activeId) tabs.querySelector('.current')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })

  async function focusPrograms() {
    closeMenu()
    if (!layout.Explorer) change('Explorer')
    await tick()
    explorer.focusPrograms()
  }

  async function navigateTabs(event: KeyboardEvent, id: string) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const ids = workspace.tabs
    switchTo(openProgram(workspace, ids[(ids.indexOf(id) + step + ids.length) % ids.length]))
    await tick()
    tabs.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus()
  }

  function loadGraph(graph?: Graph) {
    resetExecution()
    clearIssue()
    const copy = graph && graphOf(graph)
    nodes = copy?.nodes.map(node => ({ ...node, type: 'card' })) ?? []
    edges = copy?.edges ?? []
  }

  function switchTo(next: Workspace) {
    const changed = workspace.active !== next.active
    ensureHistoryFor(next.active)
    workspace = next
    if (changed) {
      loadGraph(active)
      viewport = active ? { ...active.viewport } : { x: 0, y: 0, zoom: 1 }
    }
    if (width < 760) layout.Explorer = layout.Properties = false
  }

  async function startDemo(demo: Demo) {
    switchTo(openDemo(workspace, demo))
    layout.Output = true
    await tick()
    tools?.fit()
  }

  function confirm(action: Action, name: string) {
    if (action === 'New Program') switchTo(createProgram(workspace, name))
    else if (active) {
      if (action === 'Rename Program') workspace = editActive(workspace, { name })
      if (action === 'Duplicate Program') switchTo(createProgram(workspace, name, active))
      if (action === 'Delete Program') {
        histories.delete(active.id)
        switchTo(deleteProgram(workspace, active.id))
      }
      if (action === 'Clear Canvas') { cancelClick(); loadGraph() }
    }
  }

  function step(direction: 'undo' | 'redo') {
    closeMenu()
    if (!active) return
    const graph = history?.step(direction, active)
    if (graph) {
      cancelClick()
      workspace = editActive(workspace, graph)
      loadGraph(graph)
    }
  }

  // Flow also publishes selection, measurement and intermediate drag changes.
  // Only completed document edits should invalidate redo or create undo entries.
  $effect(() => {
    if (nodes.some(node => node.dragging)) return
    const graph = graphOf({ nodes, edges })
    untrack(() => {
      if (!active || JSON.stringify(graph) === JSON.stringify({ nodes: active.nodes, edges: active.edges })) return
      history?.record(active)
      workspace = editActive(workspace, graph)
    })
  })

  $effect(() => {
    const { x, y, zoom } = viewport
    untrack(() => {
      const old = active?.viewport
      if (old && (x !== old.x || y !== old.y || zoom !== old.zoom)) {
        workspace = editActive(workspace, { viewport: { x, y, zoom } })
      }
    })
  })

  let run = $state.raw<Run>()
  setExecution(() => run?.result)

  function resetExecution() { run = undefined }

  function execute() {
    cancelClick()
    layout.Output = true
    if (width < 760) layout.Explorer = layout.Properties = false
    run = runProgram({ nodes, edges })
  }

  function locate(id: string) {
    nodes = nodes.map(n => ({ ...n, selected: n.id === id }))
    edges = edges.map(edge => ({ ...edge, selected: false }))
    tools?.locate(id)
  }

  const nodeTypes = { card: NodeCard }
  let nodes = $state.raw<FlowNode<NodeData>[]>([])
  let edges = $state.raw<(GraphEdge & Edge)[]>([])
  let selectedEdges = $derived(edges.filter(edge => edge.selected))
  let issue = $state('')
  const rules = $derived(connectionRules(nodes, edges))
  setPortType((id, type) => rules.resolve(id, type))

  function valid(edge: FlowConnection | Edge) {
    const { source, sourceHandle, target, targetHandle } = edge
    issue = sourceHandle && targetHandle
      ? rules.error({ source, sourceHandle, target, targetHandle }) ?? ''
      : 'Choose an output and an input.'
    return !issue
  }

  function connect(edge: FlowConnection) {
    if (!valid(edge) || !edge.sourceHandle || !edge.targetHandle) return false
    resetExecution()
    return { ...edge, sourceHandle: edge.sourceHandle, targetHandle: edge.targetHandle, id: crypto.randomUUID() }
  }

  function clearIssue() { issue = '' }

  function cancelClick() {
    clearIssue()
    tools?.cancelClick()
  }

  let selection = $derived(nodes.filter(n => n.selected))
  let explorer: Explorer
  let canvas: HTMLElement
  let viewport = $state({ x: 0, y: 0, zoom: 1 })
  let tools = $state<ViewportTools>()
  let grid = $state(true)

  loadGraph(untrack(() => active))
  viewport = untrack(() => ({ ...viewport, ...active?.viewport }))

  async function insert(items: GraphNode[]) {
    resetExecution()
    cancelClick()
    edges = edges.map(edge => edge.selected ? { ...edge, selected: false } : edge)
    nodes = [
      ...nodes.map(n => n.selected ? { ...n, selected: false } : n),
      ...items.map(n => ({ ...n, type: 'card', selected: true })),
    ]
    if (width < 760) layout.Explorer = false
    const { x, y, zoom } = viewport
    if (items.some(({ position }) => position.x * zoom + x < 0 || position.y * zoom + y < 0 ||
      (position.x + size.width) * zoom + x > canvas.clientWidth ||
      (position.y + size.height) * zoom + y > canvas.clientHeight)) {
      await tick()
      tools?.fit()
    }
  }

  function add(kind: Kind) {
    const { x, y, zoom } = viewport
    const center = { x: (canvas.clientWidth / 2 - x) / zoom, y: (canvas.clientHeight / 2 - y) / zoom }
    const point = insertionPoint(nodes, center, canvas.clientWidth / zoom, canvas.clientHeight / zoom)
    void insert([createNode(kind, point)])
  }

  function copy() { if (selection.length) void insert(duplicate(selection)) }
  function remove() {
    if (selection.length || selectedEdges.length) resetExecution()
    cancelClick()
    const removed = new Set(selection.map(n => n.id))
    edges = withoutNodes(edges.filter(edge => !edge.selected), removed)
    nodes = nodes.filter(n => !removed.has(n.id))
  }

  function selectAll() {
    nodes = nodes.map(n => ({ ...n, selected: true }))
    edges = edges.map(edge => ({ ...edge, selected: true }))
  }
  function update(node: GraphNode) {
    if (nodes.find(n => n.id === node.id)?.data.value !== node.data.value) resetExecution()
    nodes = nodes.map(n => n.id === node.id ? { ...n, data: node.data, position: node.position } : n)
  }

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
    if (document.querySelector('dialog[open]')) return
    if (event.key === 'Escape') { closeMenu(); cancelClick() }
    if (event.repeat || event.altKey || event.isComposing ||
        (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]'))) return
    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase()
      if (key === 'z' || key === 'y') {
        event.preventDefault()
        step(key === 'y' || event.shiftKey ? 'redo' : 'undo')
        return
      }
      if (key === 'a' || key === 'd') {
        event.preventDefault()
        if (key === 'a') selectAll()
        else copy()
      }
      return
    }
    if (event.key === 'Delete' || event.key === 'Backspace') remove()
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
    {#each ['File', 'Edit', 'View', 'Help'] as name}
      <div class="relative">
        <button aria-expanded={menu === name} onclick={() => menu = menu === name ? '' : name}>{name}</button>
        {#if menu === name}
          <div class="dropdown">
            {#if name === 'File'}
              <button onclick={() => { closeMenu(); command.show('New Program') }}>New Program</button>
              <button onclick={() => { closeMenu(); demoDialog.show() }}>Open Demo</button>
              <button disabled={!workspace.programs.length} onclick={focusPrograms}>Open Program</button>
              {#each (['Rename Program', 'Duplicate Program', 'Delete Program'] as const) as action}
                <button disabled={!active} onclick={() => { closeMenu(); command.show(action, active?.name) }}>{action}</button>
              {/each}
              <hr class="my-1 border-[var(--border)]"/>
              <button disabled={!!busy} onclick={chooseFile}>Import JSON</button>
              {#each (['JSON', 'SVG', 'PNG'] as const) as format}
                <button disabled={!!busy || !active || (format !== 'JSON' && !nodes.length)}
                  onclick={() => exportFile(format)}>Export {format}</button>
              {/each}
            {:else if name === 'Edit'}
              <button disabled={!active || !history?.available('undo')} onclick={() => step('undo')}>Undo</button>
              <button disabled={!active || !history?.available('redo')} onclick={() => step('redo')}>Redo</button>
              <button disabled={!selection.length} onclick={() => { copy(); closeMenu() }}>Duplicate Selection</button>
              <button disabled={!selection.length && !selectedEdges.length} onclick={() => { remove(); closeMenu() }}>Delete Selection</button>
              <button disabled={!nodes.length} onclick={() => { selectAll(); closeMenu() }}>Select All</button>
              <button disabled={!nodes.length} onclick={() => { closeMenu(); command.show('Clear Canvas', active?.name) }}>Clear Canvas</button>
            {:else if name === 'View'}
              {#each panels as panel}
                <button aria-pressed={layout[panel]} onclick={() => change(panel)}>
                  <Check class={layout[panel] ? '' : 'invisible'}/>{panel}<kbd>{panel[0]}</kbd>
                </button>
              {/each}
              <button disabled={!active || viewport.zoom >= maxZoom} onclick={() => { tools?.zoomIn(); closeMenu() }}>Zoom In</button>
              <button disabled={!active || viewport.zoom <= minZoom} onclick={() => { tools?.zoomOut(); closeMenu() }}>Zoom Out</button>
              <button disabled={!nodes.length} onclick={() => { tools?.fit(); closeMenu() }}>Fit View</button>
              <button disabled={!active} onclick={() => { tools?.reset(); closeMenu() }}>Reset View</button>
              <button aria-pressed={grid} onclick={() => { grid = !grid; closeMenu() }}>Toggle Grid</button>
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
    <button class="run" disabled={!nodes.length} onclick={execute} title="Run Program" aria-label="Run Program"><Play size={14} fill="currentColor"/><span>Run</span></button>
    <button class="icon" disabled={!run} onclick={resetExecution} title="Reset Execution" aria-label="Reset Execution"><RotateCcw/></button>
  </div>
</header>

<div class="workspace flex min-h-0 min-w-0">
  <DemoDialog bind:this={demoDialog} open={startDemo}/>
  <ProgramDialog bind:this={command} programs={workspace.programs} {confirm}/>
  <Explorer bind:this={explorer} {workspace} create={() => command.show('New Program')}
    open={id => switchTo(openProgram(workspace, id))} {add} hidden={!layout.Explorer}/>
  <main class="flex min-w-0 flex-1 flex-col">
    <div class="tabs" bind:this={tabs} role="tablist" aria-label="Programs">
      {#each workspace.tabs as id (id)}
        {@const name = workspace.programs.find(p => p.id === id)!.name}
        <div class="tab" class:current={id === workspace.active}>
          <button role="tab" onkeydown={event => navigateTabs(event, id)} aria-selected={id === workspace.active} title={name}
            onclick={() => switchTo(openProgram(workspace, id))}><FileCode2/><span class="truncate">{name}</span></button>
          <button class="icon" aria-label={'Close ' + name} onclick={() => switchTo(closeTab(workspace, id))}><X/></button>
        </div>
      {/each}
    </div>
    <section class="canvas" aria-label="Graph editor" bind:this={canvas}>
      {#if active}
        {#key active.id}
          <!-- Let NodeWeave explain direction errors as well as type and cycle errors. -->
          <SvelteFlow elevateEdgesOnSelect={false} connectionMode={ConnectionMode.Loose} bind:nodes bind:edges bind:viewport {nodeTypes}
            isValidConnection={valid} onbeforeconnect={connect} onconnectstart={cancelClick}
            onconnectend={(_, state) => { if (!state.toHandle) clearIssue() }}
            onpaneclick={clearIssue} onclickconnectstart={clearIssue} clickConnect={true}
            nodeDragThreshold={0} deleteKey={[]} multiSelectionKey={['Control', 'Meta']} {minZoom} {maxZoom}
            forceColorMode="dark">
            {#if grid}<Background gap={21} size={1.8} patternColor="#354347" bgColor="var(--background)"/>{/if}
            <ViewportTools bind:this={tools} bind:grid zoom={viewport.zoom} empty={!nodes.length}/>
          </SvelteFlow>
        {/key}
      {/if}
      {#if issue}
        <div class="connection-issue" role="alert">
          <TriangleAlert size={16}/>{issue}
          <button class="icon" aria-label="Dismiss connection error" onclick={clearIssue}><X/></button>
        </div>
      {/if}
      {#if !nodes.length}
        <div class="welcome flex flex-col items-center text-center">
          <img src="/weave.svg" alt=""/>
          <h1>Welcome to NodeWeave</h1>
          {#if active}
            <p>Choose a node from the library to start editing.</p>
            <div class="actions flex flex-wrap justify-center gap-3">
              <button class="primary" onclick={async () => {
                if (!layout.Explorer) change('Explorer')
                await tick()
                explorer.focusSearch()
              }}>Search nodes</button>
              <button onclick={() => demoDialog.show()}><BookOpen/>Open Demo</button>
            </div>
          {:else}
            <p>{workspace.programs.length ? 'Reopen a program in Explorer or start a new one.' : 'Create your first visual program.'}</p>
            <div class="actions flex flex-wrap justify-center gap-3">
              <button class="primary" onclick={() => command.show('New Program')}>Create program</button>
              <button disabled={!!busy} onclick={chooseFile}>Import JSON</button>
              <button onclick={() => demoDialog.show()}>Open Demo</button>
              {#if workspace.programs.length}
                <button onclick={focusPrograms}>Open program</button>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    </section>
    {#if layout.Output}
      <Output {run} {nodes} {edges} {locate} hide={() => change('Output')}/>
    {/if}
  </main>
  {#if layout.Properties}
    <Properties {selection} edgeCount={selectedEdges.length} {copy} {remove} {update}/>
  {/if}
</div>

<footer class="flex items-center gap-2">
  <HardDrive/><span class:warning={conflict || status.includes('temporary')} aria-live="polite">{busy || status}</span>
  <span class="ml-auto"></span><Workflow/> {nodes.length} {nodes.length === 1 ? 'node' : 'nodes'} <span class="divider"></span><Cable/> {edges.length} {edges.length === 1 ? 'connection' : 'connections'}
  <button class="icon" aria-label="Workspace guide" onclick={() => show('Workspace guide')}><CircleHelp/></button>
</footer>

<input hidden type="file" accept=".json,application/json" bind:this={picker} onchange={importFile}/>
<dialog bind:this={importing} aria-labelledby="import-title" oncancel={() => reader?.abort()}>
  <h2 id="import-title">Importing JSON…</h2>
  <div class="actions flex justify-end"><button onclick={() => reader?.abort()}>Cancel</button></div>
</dialog>
<dialog bind:this={fileError} aria-labelledby="file-error">
  <h2 id="file-error">File operation failed</h2>
  <p role="alert" class="wrap-anywhere">{failure}</p>
  <div class="actions flex justify-end"><button onclick={() => fileError.close()}>Close</button></div>
</dialog>

<dialog bind:this={dialog} aria-labelledby="help-title">
  <div class="flex items-center justify-between">
    <h2 id="help-title">{help}</h2>
    <button class="icon" aria-label="Close" onclick={() => dialog.close()}><X/></button>
  </div>
  {#if help === 'Workspace guide'}
    <p>Use File to manage programs. Closing a tab keeps the program in Explorer. Changes save locally in this browser. Set input values in Properties, connect the result to Display Result, then press Run. Reset clears results and errors without changing your graph.</p>
    <p>File → Export JSON downloads the active program. Import JSON opens a separate copy. SVG and PNG include the entire graph at any zoom.</p>
    <p>Drag from a filled output on the right to a matching input on the left, or click both ports. Any accepts a Number, String or Boolean. Click a wire and press Delete to disconnect it.</p>
    <p>Click a library item to add it. Drag nodes to move them or drag the background to pan. Scroll to zoom. Select a node to edit its label, notes and position in Properties.</p>
  {:else}
    {#each panels as panel}<p class="flex">Toggle {panel}<kbd>{panel[0]}</kbd></p>{/each}
    <p class="flex">Undo / Redo<kbd>Ctrl / ⌘ + Z / Shift + Z</kbd></p>
    <p class="flex">Select multiple<kbd>Ctrl / ⌘ + click</kbd></p>
    <p class="flex">Box select<kbd>Shift + drag</kbd></p>
    <p class="flex">Select all<kbd>Ctrl / ⌘ + A</kbd></p>
    <p class="flex">Duplicate<kbd>Ctrl / ⌘ + D</kbd></p>
    <p class="flex">Delete<kbd>Delete / Backspace</kbd></p>
    <p class="flex">Keyboard shortcuts<kbd>?</kbd></p>
    <p class="flex">Close menu or dialog<kbd>Esc</kbd></p>
  {/if}
</dialog>
