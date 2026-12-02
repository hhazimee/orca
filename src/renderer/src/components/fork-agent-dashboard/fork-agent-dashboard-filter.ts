import type {
  ForkDashboardGroupRow,
  ForkDashboardRow,
  ForkDashboardSection
} from './fork-agent-dashboard-rows'

export function forkDashboardTotals(
  rows: readonly ForkDashboardRow[]
): Record<ForkDashboardSection, number> {
  const totals: Record<ForkDashboardSection, number> = { needs: 0, running: 0, done: 0 }
  for (const row of rows) {
    if (row.kind === 'project') {
      totals.needs += row.counts.needs
      totals.running += row.counts.running
      totals.done += row.counts.done
    }
  }
  return totals
}

/** Keeps matching projects and the group headers above them; counts projects with no chats. */
export function filterForkDashboardRows(
  rows: readonly ForkDashboardRow[],
  filter: { openOnly: boolean; section: ForkDashboardSection | null }
): { rows: ForkDashboardRow[]; quietCount: number } {
  const kept: ForkDashboardRow[] = []
  const ancestors: { row: ForkDashboardGroupRow; emitted: boolean }[] = []
  let quietCount = 0
  for (const row of rows) {
    while ((ancestors.at(-1)?.row.depth ?? -1) >= row.depth) {
      ancestors.pop()
    }
    if (row.kind === 'group') {
      ancestors.push({ row, emitted: false })
      continue
    }
    if (row.chats.length === 0) {
      quietCount += 1
    }
    const keep = filter.section
      ? row.counts[filter.section] > 0
      : !filter.openOnly || row.chats.length > 0
    if (!keep) {
      continue
    }
    for (const ancestor of ancestors) {
      if (!ancestor.emitted) {
        kept.push(ancestor.row)
        ancestor.emitted = true
      }
    }
    kept.push(row)
  }
  return { rows: kept, quietCount }
}
