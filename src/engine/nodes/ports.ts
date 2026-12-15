import type { Kind } from '../../models/node'

export type DataType = 'Number' | 'String' | 'Boolean'
export type PortType = DataType | 'Any'
export type Port = { id: string; label: string; type: PortType }
type Ports = { inputs: Port[]; outputs: Port[] }

function port(id: string, label: string, type: PortType): Port {
  return { id, label, type }
}

function definition(inputs: Port[], output?: PortType): Ports {
  return { inputs, outputs: output ? [port('out', 'Result', output)] : [] }
}

function pair(type: PortType) {
  return [port('a', 'A', type), port('b', 'B', type)]
}

const math = definition(pair('Number'), 'Number')
const comparison = definition(pair('Number'), 'Boolean')
const logic = definition(pair('Boolean'), 'Boolean')

export const ports: Record<Kind, Ports> = {
  Number: definition([], 'Number'),
  String: definition([], 'String'),
  Boolean: definition([], 'Boolean'),
  Add: math, Subtract: math, Multiply: math, Divide: math,
  Equal: definition(pair('Any'), 'Boolean'),
  'Greater Than': comparison, 'Less Than': comparison,
  AND: logic, OR: logic,
  NOT: definition([port('value', 'In', 'Boolean')], 'Boolean'),
  Concatenate: definition(pair('String'), 'String'),
  Length: definition([port('text', 'Text', 'String')], 'Number'),
  Select: definition([
    port('condition', 'Condition', 'Boolean'),
    port('true', 'True', 'Any'),
    port('false', 'False', 'Any'),
  ], 'Any'),
  'Display Result': definition([port('value', 'Value', 'Any')]),
}
