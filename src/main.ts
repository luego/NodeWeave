import '@xyflow/svelte/dist/style.css'
import { mount } from 'svelte'
import './styles/app.css'
import App from './App.svelte'

import { loadWorkspace } from './features/workspace/local'
import { initialWorkspace } from './features/workspace/programs'

async function start() {
  const target = document.getElementById('app')!
  target.textContent = 'Opening workspace…'
  const local = await loadWorkspace().catch(() => undefined)
  target.replaceChildren()
  mount(App, {
    target,
    props: { initial: local?.saved ?? initialWorkspace(), db: local?.db, restored: !!local?.saved },
  })
}

void start()
