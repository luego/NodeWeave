import { createContext } from 'svelte'
import type { ExecutionResult } from '../../engine/runtime/execute'

export const [getExecution, setExecution] = createContext<() => ExecutionResult | undefined>()
