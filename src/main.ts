import '@xyflow/svelte/dist/style.css'
import { mount } from 'svelte'
import './styles/app.css'
import App from './App.svelte'

import { InvalidWorkspace, loadWorkspace } from './features/workspace/local'
import { initialWorkspace } from './features/workspace/programs'

async function start() {
  const target = document.getElementById('app')!
  target.textContent = 'Opening workspace…'
  let restoreError = ''
  const local = await loadWorkspace().catch(error => {
    if (error instanceof InvalidWorkspace) restoreError = error.message
    return undefined
  })
  target.replaceChildren()
  mount(App, {
    target,
    props: { restoreError, initial: local?.saved ?? initialWorkspace(), save: local?.save, restored: !!local?.saved },
  })
}

void start()
