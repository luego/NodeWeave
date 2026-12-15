import { ports } from '../../engine/nodes/ports'
import type { Category, GraphNode, Kind, Value } from '../../models/node'
import { createNode } from '../graph-editor/edit'
import { availableName, createProgram, type Graph, type Workspace } from './programs'

// Each builder creates fresh nodes. Sources follow the input order in the port catalog.
function graphBuilder() {
  const graph: Graph = { nodes: [], edges: [] }
  function add(kind: Kind, label: string, column: number, row: number, ...sources: GraphNode[]) {
    const node = createNode(kind, { x: column * 254, y: row * 184 })
    node.data.label = label
    graph.nodes.push(node)
    sources.forEach((source, index) => graph.edges.push({
      id: crypto.randomUUID(), source: source.id, sourceHandle: 'out', target: node.id, targetHandle: ports[kind].inputs[index].id,
    }))
    return node
  }

  function input(label: string, value: Value, column: number, row: number) {
    const kind = typeof value === 'number' ? 'Number' : typeof value === 'string' ? 'String' : 'Boolean'
    const node = add(kind, label, column, row)
    node.data.value = value
    return node
  }
  return { graph, add, input }
}

export type Demo = {
  name: string
  category: Category
  description: string
  build: (builder: ReturnType<typeof graphBuilder>) => void
}

export const demos: Demo[] = [
  {
    name: 'Split the bill', category: 'Math', description: 'Calculate each share after a discount.',
    build({ input, add }) {
      const price = input('Ticket price', 12, 0, 0)
      const count = input('Tickets', 8, 0, 1)
      const cost = add('Multiply', 'Ticket cost', 1, 0.5, price, count)
      const discount = input('Discount', 16, 1, 1.5)
      const total = add('Subtract', 'Discounted total', 2, 1, cost, discount)
      const people = input('People', 4, 2, 2)
      const share = add('Divide', 'Equal shares', 3, 1.5, total, people)
      add('Display Result', 'Per person', 4, 1.5, share)
    },
  },
  {
    name: 'Guest list', category: 'Logic', description: 'Combine membership, invitations and capacity.',
    build({ input, add }) {
      const member = input('Member', false, 0, 0)
      const invited = input('Invited', true, 0, 1)
      const eligible = add('OR', 'On the list', 1, 0.5, member, invited)
      const full = input('Room full', false, 0, 2)
      const space = add('NOT', 'Space available', 1, 2, full)
      const admit = add('AND', 'Can enter', 2, 1.25, eligible, space)
      add('Display Result', 'Admit guest', 3, 1.25, admit)
    },
  },
  {
    name: 'Greeting builder', category: 'String', description: 'Join two strings and count the characters.',
    build({ input, add }) {
      const greeting = input('Greeting', 'Hello, ', 0, 0)
      const name = input('Recipient', 'Ada!', 0, 1)
      const message = add('Concatenate', 'Personalize', 1, 0.5, greeting, name)
      add('Display Result', 'Message', 2, 0, message)
      const length = add('Length', 'Count characters', 2, 1, message)
      add('Display Result', 'Length', 3, 1, length)
    },
  },
  {
    name: 'What to wear', category: 'Conditional', description: 'Choose an outfit using a temperature threshold.',
    build({ input, add }) {
      const temperature = input('Temperature (°C)', 18, 0, 0)
      const threshold = input('Threshold (°C)', 20, 0, 1)
      const cool = add('Less Than', 'Below threshold', 1, 0.5, temperature, threshold)
      const jacket = input('Cool weather', 'Jacket', 1, 1.5)
      const shirt = input('Warm weather', 'T-shirt', 1, 2.5)
      const choice = add('Select', 'Pick an outfit', 2, 1.5, cool, jacket, shirt)
      add('Display Result', 'Wear today', 3, 1.5, choice)
    },
  },
  {
    name: 'Supply budget', category: 'Math', description: 'Combine five line items in a 20-node calculation.',
    build({ input, add }) {
      const items = [
        ['Paper', 5, 4], ['Pens', 2, 6], ['Folders', 3, 5], ['Clips', 4, 2], ['Labels', 7, 3],
      ] as const
      const totals = items.map(([item, price, count], i) => {
        // Stagger the two inputs so each price wire passes between quantity cards.
        const row = i * 1.2
        const unit = input(item + ' price', price, 0, row + 0.5)
        const quantity = input(item + ' quantity', count, 1, row)
        return add('Multiply', item + ' cost', 2, row + 0.25, quantity, unit)
      })
      const writing = add('Add', 'Writing supplies', 3, 0.85, totals[0], totals[1])
      const filing = add('Add', 'Filing supplies', 3, 3.25, totals[2], totals[3])
      const subtotal = add('Add', 'Subtotal', 4, 2.05, writing, filing)
      const total = add('Add', 'Include labels', 5, 3.55, subtotal, totals[4])
      add('Display Result', 'Total budget', 6, 3.55, total)
    },
  },
]

export function openDemo(workspace: Workspace, demo: Demo) {
  const builder = graphBuilder()
  demo.build(builder)
  return createProgram(workspace, availableName(workspace, demo.name), builder.graph)
}
