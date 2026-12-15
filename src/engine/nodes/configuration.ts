import type { Kind, NodeData } from '../../models/node'

export function initialData(kind: Kind): NodeData {
  const data: NodeData = { kind, label: kind, notes: '' }
  if (kind === 'Number') data.value = 0
  if (kind === 'String') data.value = ''
  if (kind === 'Boolean') data.value = false
  return data
}

export function configurationError({ kind, value }: NodeData): string | null {
  if (kind === 'Number' && !Number.isFinite(value)) return 'Enter a finite number in Properties.'
  if (kind === 'String' && typeof value !== 'string') return 'Enter a string in Properties.'
  if (kind === 'Boolean' && typeof value !== 'boolean') return 'Choose true or false in Properties.'
  return null
}
