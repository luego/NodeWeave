export const panels = ['Explorer', 'Output', 'Properties'] as const
export type Panel = typeof panels[number]

export function initialLayout(width: number): Record<Panel, boolean> {
  return { Explorer: width >= 760, Output: true, Properties: width >= 1040 }
}

export function toggle(layout: Record<Panel, boolean>, panel: Panel, width: number) {
  const next = { ...layout, [panel]: !layout[panel] }
  if (width < 1040 && panel !== 'Output' && next[panel]) {
    next[panel === 'Explorer' ? 'Properties' : 'Explorer'] = false
  }
  return next
}
