import type { Program } from '../workspace/programs'
import { exportJSON } from './document'
import { imageBlob } from './image'

export type Format = 'JSON' | 'SVG' | 'PNG'

export function filename(name: string, format: Format) {
  const base = name.replace(/[<>:"/\\|?*\p{Cc}]+/gu, '-').replace(/\s+/g, ' ').trim()
    .replace(/^\.+|[. ]+$/g, '').trim()
  return (base || 'NodeWeave') + '.' + format.toLowerCase()
}

export async function download(program: Program, format: Format) {
  const blob = format === 'JSON'
    ? new Blob([exportJSON(program)], { type: 'application/json' })
    : await imageBlob(program, format)
  const link = document.createElement('a')
  link.download = filename(program.name, format)
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
