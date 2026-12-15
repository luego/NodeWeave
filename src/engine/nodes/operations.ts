import type { Kind } from '../../models/node'
import type { Operation } from '../runtime/execute'

const input: Operation = (_, { data }) => ({ out: data.value! })

// The planner checks every wire and the runtime checks each producer's output.
function numeric(apply: (a: number, b: number) => number | boolean): Operation {
  return ({ a, b }) => ({ out: apply(a as number, b as number) })
}

export const operations: Readonly<Record<Kind, Operation>> = {
  Number: input,
  String: input,
  Boolean: input,
  Add: numeric((a, b) => a + b),
  Subtract: numeric((a, b) => a - b),
  Multiply: numeric((a, b) => a * b),
  Divide: numeric((a, b) => {
    if (b === 0) throw new Error('Division by zero. Use a nonzero value for input B.')
    return a / b
  }),
  Equal: ({ a, b }) => ({ out: a === b }),
  'Greater Than': numeric((a, b) => a > b),
  'Less Than': numeric((a, b) => a < b),
  AND: ({ a, b }) => ({ out: a && b }),
  OR: ({ a, b }) => ({ out: a || b }),
  NOT: ({ value }) => ({ out: !value }),
  Concatenate: ({ a, b }) => ({ out: (a as string) + (b as string) }),
  Length: ({ text }) => ({ out: Array.from(text as string).length }),
  Select: inputs => ({ out: inputs.condition ? inputs.true : inputs.false }),
  // A sink's resolved input is already present in the run result.
  'Display Result': () => ({}),
}
