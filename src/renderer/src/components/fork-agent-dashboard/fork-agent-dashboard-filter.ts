import type {
  ForkDashboardProjectRow,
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

/** Matching projects as one flat list, busiest first; counts projects with no chats. */
export function filterForkDashboardRows(
  rows: readonly ForkDashboardRow[],
  filter: { openOnly: boolean; section: ForkDashboardSection | null }
): { rows: ForkDashboardProjectRow[]; quietCount: number } {
  const kept: ForkDashboardProjectRow[] = []
  let quietCount = 0
  for (const row of rows) {
    if (row.kind === 'group') {
      continue
    }
    if (row.chats.length === 0) {
      quietCount += 1
    }
    const keep = filter.section
      ? row.counts[filter.section] > 0
      : !filter.openOnly || row.chats.length > 0
    if (keep) {
      kept.push(row.depth === 0 ? row : { ...row, depth: 0 })
    }
  }
  kept.sort(
    (a, b) =>
      b.counts.needs - a.counts.needs ||
      b.counts.running - a.counts.running ||
      (b.lastActivityAt ?? 0) - (a.lastActivityAt ?? 0)
  )
  return { rows: kept, quietCount }
}
