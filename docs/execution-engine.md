# Standalone execution engine

H3 provides synchronous TypeScript evaluation without a browser, Svelte, Svelte Flow or a backend. Run `npm run test -- tests/integration/execute.test.ts` to exercise it in Node.js. See [the integration fixture](../tests/integration/execute.test.ts) for a complete example.

## Calling the engine

Import `executeGraph` from [execute.ts](../src/engine/runtime/execute.ts) and pass a graph and a trusted operation table. The graph contains arrays of GraphNode and GraphEdge records. The table maps existing node kinds to synchronous functions. Never take functions from a graph document. The production operation library and the Run and Reset controls belong to H4.

Each operation receives a frozen record keyed by input port ID and a copy of the node's ID and data. Return a record keyed by declared output port ID. A sink returns an empty record. Values must be finite numbers, strings or Booleans matching the resolved port type. Use deterministic functions without external side effects. Labels, notes and positions have no built-in runtime behavior.

A successful call returns `{ ok: true, results }`. The results map is keyed by node ID and iterates in execution order. Each entry contains the resolved inputs and a snapshot of the outputs. For example, read a sink's incoming value with `run.results.get(sinkId)?.inputs.value` after checking `run.ok`.

A failure returns `{ ok: false, phase, error }`. The phase distinguishes validation from execution. The error contains a message and relevant node, edge or port IDs. The engine stops at the first failure and discards partial results. Each call starts with fresh state.

## Validation and ordering

1. [planGraph](../src/engine/graph/plan.ts) checks node and connection IDs, known node kinds, endpoints, port directions, type constraints and single-source inputs. It shares the editor's port rules. This check covers execution data. Import schema validation belongs to H6.
2. Count incoming wires and build a list of consumers for each producer. Two different inputs may depend on the same producer. Both wires count.
3. Use Kahn's topological sort. Seed a FIFO queue with dependency-free nodes in document order. Append newly ready consumers in document order. Reordering the wires leaves this order unchanged. If nodes remain blocked, follow blocked predecessors to identify a member of a cycle.
4. Require every declared input and an operation for every node before running any operation. All components participate, including disconnected branches. An empty graph succeeds with an empty map.
5. Evaluate each node once. Read inputs from previously validated upstream outputs by node and port ID. Fan-out reuses the same result. Operation failures and missing, extra or mistyped outputs stop the run.

There is no parallel, asynchronous, incremental or live execution. The engine never writes to the graph or stores results in the editor.
