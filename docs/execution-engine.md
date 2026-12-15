# Standalone execution engine

NodeWeave provides synchronous TypeScript evaluation without a browser, Svelte, Svelte Flow or a backend. Run `npm run test -- tests/integration/library.test.ts` to exercise it in Node.js. See [the integration fixture](../tests/integration/library.test.ts) for a complete example.

## Calling the engine

Import `executeGraph` from [execute.ts](../src/engine/runtime/execute.ts) and pass a graph and a trusted operation table. The graph contains arrays of GraphNode and GraphEdge records. The table maps existing node kinds to synchronous functions. Never take functions from a graph document. The editor uses the [built-in registry](../src/engine/nodes/operations.ts). Create configured data with [initialData](../src/engine/nodes/configuration.ts).

Each operation receives a frozen record keyed by input port ID and a copy of the node's ID and data. Return a record keyed by declared output port ID. A sink returns an empty record. Values must be finite numbers, strings or Booleans matching the resolved port type. Use deterministic functions without external side effects. Labels, notes and positions have no built-in runtime behavior.

A successful call returns `{ ok: true, results }`. The results map is keyed by node ID and iterates in execution order. Each entry contains the resolved inputs and a snapshot of the outputs. For example, read a sink's incoming value with `run.results.get(sinkId)?.inputs.value` after checking `run.ok`.

A failure returns `{ ok: false, phase, error }`. The phase distinguishes validation from execution. The error contains a message and relevant node, edge or port IDs. The engine stops at the first failure and discards partial results. Each call starts with fresh state.

## Validation and ordering

1. [planGraph](../src/engine/graph/plan.ts) checks node and connection IDs, known node kinds, input configuration, endpoints, port directions, type constraints and single-source inputs. It shares the editor's port rules. After schema validation, the document reader uses draft mode to allow unwired inputs and explicitly blank Number values. Execution always uses the full checks.
2. Count incoming wires and build a list of consumers for each producer. Two different inputs may depend on the same producer. Both wires count.
3. Use Kahn's topological sort. Seed a FIFO queue with dependency-free nodes in document order. Append newly ready consumers in document order. Reordering the wires leaves this order unchanged. If nodes remain blocked, follow blocked predecessors to identify a member of a cycle.
4. Require every declared input and an operation for every node before running any operation. All components participate, including disconnected branches. An empty graph succeeds with an empty map.
5. Evaluate each node once. Read inputs from previously validated upstream outputs by node and port ID. Fan-out reuses the same result. Operation failures and missing, extra or mistyped outputs stop the run.

There is no parallel, asynchronous, incremental or live execution. The engine never writes to the graph. The editor holds one transient run.

## Built-in operations

| Nodes | Behavior |
| --- | --- |
| Number, String, Boolean | Read the configured value. Defaults are 0, empty text and false. Empty or non-finite numbers fail validation. |
| Add, Subtract, Multiply, Divide | Compute A + B, A − B, A × B or A ÷ B. A zero divisor raises a runtime error. Numeric outputs must be finite. |
| Equal | Compare matching primitive types with strict equality. String comparison is case-sensitive. |
| Greater Than, Less Than | Compare numeric A and B. Equal operands return false. |
| AND, OR, NOT | Apply Boolean conjunction, disjunction or negation. |
| Concatenate | Join A followed by B without a separator. |
| Length | Count Unicode code points, so a single supplementary character counts once. A composed visual symbol may contain several code points. |
| Select | Choose the True or False input according to Condition. Both choices must share a type. Both upstream branches execute, including the unselected one. |
| Display Result | Expose the resolved Value input in the editor. This sink has no output ports. |

Run reports elapsed validation and evaluation time in milliseconds. Results follow document order in the panel. Explicit Display Result nodes take precedence over the fallback list of terminal values. Reset returns the panel to Idle. No results or timing data enter the graph.
