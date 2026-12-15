import { ports } from '../../engine/nodes/ports'
import { connectionRules } from '../../engine/validation/connections'
import { categoryOf, type Category } from '../../models/node'
import { formatValue } from '../execution/run'
import { portY, size } from '../graph-editor/edit'
import type { Program } from '../workspace/programs'

// Standalone SVGs cannot depend on stylesheets, fonts or the live editor DOM.
const colors: Record<Category, string> = {
  Input: '#54c6bc', Math: '#e5a84b', Comparison: '#72a9cc', Logic: '#e58c78',
  String: '#9cc495', Conditional: '#cfa65e', Output: '#51ce97',
}
const types = { Number: colors.Comparison, String: colors.String, Boolean: colors.Math, Any: '#aab8b6' }

function escapeXML(text: string) {
  return text.replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '�')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function graphSVG({ name, nodes, edges }: Program) {
  if (!nodes.length) throw new Error('Add a node before exporting an image.')
  const byId = new Map(nodes.map(node => [node.id, node]))
  const { resolve } = connectionRules(nodes, edges)
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  const cards = nodes.map(({ id, position: { x, y }, data }) => {
    left = Math.min(left, x)
    top = Math.min(top, y)
    right = Math.max(right, x + size.width)
    bottom = Math.max(bottom, y + size.height)
    const category = categoryOf(data.kind)
    const color = colors[category]
    const { inputs, outputs } = ports[data.kind]
    const handles = [inputs, outputs].flatMap((group, side) => group.map((port, i) => {
      const cy = portY(i, group.length)
      const type = resolve(id, port.type)
      const ink = types[type]
      return `<circle cx="${side ? size.width : 0}" cy="${cy}" r="6" fill="${side ? ink : '#192124'}" stroke="${ink}" stroke-width="2"/>
        <text x="${side ? size.width - 13 : 13}" y="${cy + 4}" text-anchor="${side ? 'end' : 'start'}" fill="${ink}" font-size="11">${side ? '' : port.label + '  '}${type}</text>`
    })).join('')
    const value = data.value == null ? 'Unset' : formatValue(data.value)
    return `<g transform="translate(${x} ${y})">
      <rect width="${size.width}" height="${size.height}" rx="6" stroke="#414b50" fill="#222b2f"/>
      <rect width="${size.width}" height="31" rx="5" fill="${color}" fill-opacity=".12"/>
      <text x="12" y="21" font-size="12" font-weight="600" fill="${color}">${data.kind}</text>
      <svg x="12" y="34" width="164" height="44" overflow="hidden">
        <text y="16" font-size="14" font-weight="600">${escapeXML(data.label.trim() || data.kind)}</text>
        <text y="35" font-size="12" fill="#aab8b6">${escapeXML(data.notes.trim() || category)}</text>
      </svg>
      ${category === 'Input' ? `<rect x="12" y="96" width="98" height="29" rx="4" fill="#192124"/>
        <svg x="20" y="96" width="82" height="29" overflow="hidden"><text y="19" font-family="monospace" font-size="13">${escapeXML(value)}</text></svg>` : ''}
      ${handles}
    </g>`
  })
  const wires = edges.map(edge => {
    const source = byId.get(edge.source)!
    const target = byId.get(edge.target)!
    const inputs = ports[target.data.kind].inputs
    const x = source.position.x + size.width
    const y = source.position.y + portY(0, 1)
    const endX = target.position.x
    const endY = target.position.y + portY(inputs.findIndex(p => p.id === edge.targetHandle), inputs.length)
    const bend = Math.max(40, (endX - x) / 2)
    // Include the control points, even for wires running back to the left.
    left = Math.min(left, endX - bend)
    right = Math.max(right, x + bend)
    let path = `M${x} ${y} C${x + bend} ${y} ${endX - bend} ${endY} ${endX} ${endY}`
    if (endX < x && Math.abs(source.position.y - target.position.y) < size.height) {
      // A horizontal return wire would pass underneath both cards.
      const lane = Math.max(source.position.y, target.position.y) + size.height + 24
      bottom = Math.max(bottom, lane)
      path = `M${x} ${y} C${x + bend} ${y} ${x + bend} ${lane} ${x} ${lane} H${endX} C${endX - bend} ${lane} ${endX - bend} ${endY} ${endX} ${endY}`
    }
    return `<path d="${path}" stroke="#72a9cc" stroke-width="2.5" fill="none"/>`
  })
  const width = Math.ceil(right - left) + 64
  const height = Math.ceil(bottom - top) + 64
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) throw new Error('Move the nodes closer together before exporting.')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left - 32} ${top - 32} ${width} ${height}" font-family="system-ui,sans-serif" fill="#e4e9e7">
    <title>${escapeXML(name)}</title>
    <rect x="${left - 32}" y="${top - 32}" width="${width}" height="${height}" fill="#111719"/>
    ${wires.join('\n')}
    ${cards.join('\n')}
  </svg>`
  return { svg, width, height }
}

export async function imageBlob(program: Program, format: 'SVG' | 'PNG') {
  const { svg, width, height } = graphSVG(program)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  if (format === 'SVG') return blob

  // Limit raster memory while keeping the entire graph in frame.
  const scale = Math.min(2, 16384 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)))
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('PNG rendering is unavailable. Try SVG instead.')
  const image = new Image()
  image.src = URL.createObjectURL(blob)
  try {
    await image.decode()
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => {
      if (result) resolve(result)
      else reject(new Error('Could not encode the PNG. Try SVG instead.'))
    }, 'image/png'))
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
