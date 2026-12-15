import { createContext } from 'svelte'
import type { PortType } from '../../engine/nodes/ports'

export const [getPortType, setPortType] = createContext<(id: string, type: PortType) => PortType>()
