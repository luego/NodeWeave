# Execution engine design

H2 edits nodes and connections without an execution engine. Labels and notes are display metadata. The idle output panel represents the initial state.

H2 validates node and port identity, direction, Number, String and Boolean compatibility, one source per input, output fan-out and cycle prevention. H3 will validate the entire graph including required inputs before any evaluation. Process dependencies first with a stable tie order, resolve values from upstream ports and evaluate each required node once. Report errors with the responsible node. Keep results in run-local memory and leave the input document unchanged. Test this API directly in Vitest without the editor.

H4 will extend the existing port definitions with configuration and operations. Select chooses between compatible values using a Boolean. Division by zero is a runtime error. Display Result exposes calculated values. Execution is synchronous and deterministic, with no user-supplied code.
