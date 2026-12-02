import { defineFixture } from '../../component-fixtures/component-fixture'
import type { ForkDashboardSection } from './fork-agent-dashboard-rows'
import { filterForkDashboardRows, forkDashboardTotals } from './fork-agent-dashboard-filter'
import {
  DASHBOARD_FIXTURE_GROUPS,
  DASHBOARD_FIXTURE_REPOS,
  DASHBOARD_FIXTURE_ROWS
} from './fork-agent-dashboard-data-fixture'
import { ForkAgentDashboardView } from './ForkAgentDashboardView'

const noop = (): void => {}
const NOW = Date.now()
const STORE = { projectGroups: DASHBOARD_FIXTURE_GROUPS, repos: DASHBOARD_FIXTURE_REPOS }

function Dashboard({
  section = null,
  noChats = false
}: {
  section?: ForkDashboardSection | null
  noChats?: boolean
}) {
  const rows = noChats
    ? DASHBOARD_FIXTURE_ROWS.map((row) =>
        row.kind === 'project'
          ? { ...row, chats: [], counts: { needs: 0, running: 0, done: 0 }, lastActivityAt: null }
          : row
      )
    : DASHBOARD_FIXTURE_ROWS
  const filtered = filterForkDashboardRows(rows, { openOnly: true, section })
  return (
    <div className="bg-background p-6 text-foreground">
      <ForkAgentDashboardView
        rows={filtered.rows}
        totals={forkDashboardTotals(rows)}
        section={section}
        onSectionChange={noop}
        openOnly
        quietCount={filtered.quietCount}
        onShowQuiet={noop}
        onOpenChat={noop}
        onOpenProject={noop}
        now={NOW}
        empty={filtered.rows.some((row) => row.kind === 'project') ? null : 'no-chats'}
      />
    </div>
  )
}

export const table = defineFixture({
  width: 1100,
  store: STORE,
  render: () => <Dashboard />
})

export const filtered = defineFixture({
  width: 1100,
  store: STORE,
  render: () => <Dashboard section="needs" />
})

export const empty = defineFixture({
  width: 1100,
  store: STORE,
  render: () => <Dashboard noChats />
})
