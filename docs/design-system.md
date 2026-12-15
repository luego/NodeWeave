# Design system

Use the custom properties in src/styles/app.css. Compact graphite panels surround a dotted welcome surface. A local geometric mark and connected cubes introduce the workspace. Use system sans-serif at 13px, 11px uppercase panel titles, monospace output, 16px Lucide icons, 4px control radii and spacing in roughly 4px increments. Avoid decorative gradients, glows, glass, large shadows and purple accents.

| Role | CSS token | Color |
| --- | --- | --- |
| Background | --background | #111719 |
| Panel | --panel | #222B2F |
| Raised surface | --surface | #293337 |
| Border | --border | #414B50 |
| Primary | --primary | #16836D |
| Highlight | --highlight | #36B99C |
| Amber | --accent | #E5A84B |
| Blue | --secondary | #72A9CC |
| Text | --text | #E4E9E7 |
| Secondary text | --muted | #AAB8B6 |
| Error | --error | #DE8066 |

Use a darker emerald fill for white button text. Show hover fills, visible focus outlines, pressed states and native disabled controls. Pair color with icons and labels. Categories use teal Input, amber Math, muted blue Comparison, coral Logic, sage String, ochre Conditional and emerald Output. Port labels and validation messages convey compatibility independently of color.

Below 1040px show at most one sidebar. Below 760px use overlay drawers. Preserve the output toggle across width changes.

## Interactive canvas

The dotted grid follows the viewport. The canvas, zoom controls and file reader share a 5% to 200% zoom range. Use the lower-left toolbar for zoom, reset, fit and grid visibility. Node cards measure 188 by 152 graph units. Each header pairs a category icon with a node kind over a restrained category tint. Labels and notes truncate on the card and remain editable in Properties. A teal outline and the Properties panel identify the selection. Group selection exposes duplicate and delete actions.


Hollow inputs sit on the left and filled outputs on the right. Blue indicates Number, sage indicates String and amber indicates Boolean. Neutral Any labels resolve to a concrete type as connections constrain them. Each handle exposes its direction, name and type. Selected wires use a thicker dashed stroke and a selection count in Properties. An alert explains rejected attempts.

## Execution

The emerald Run action is disabled on an empty canvas. Reset becomes available after a run. Properties uses a numeric field, text area or Boolean selector. The canvas shows compact monospace values on input and display nodes, with full results in the scrollable Output panel. The panel pairs Idle, Completed and Failed with distinct icons and shows duration in milliseconds. A coral outline and a clickable node label identify failures. The number beside each label distinguishes nodes with identical names.
