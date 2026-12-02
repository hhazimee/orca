import { useAppStore } from '@/store'
import type { ForkDashboardProjectRow } from './fork-agent-dashboard-rows'

/** Reveals and expands the project in the sidebar, as a sidebar click would; the dashboard stays open. */
export function openForkDashboardProject(row: Pick<ForkDashboardProjectRow, 'revealRowKey'>): void {
  const state = useAppStore.getState()
  state.setSidebarBody('workspaces')
  if (!state.sidebarOpen) {
    state.setSidebarOpen(true)
  }
  state.revealSidebarRow(row.revealRowKey, { behavior: 'smooth', highlight: true })
  if (useAppStore.getState().collapsedGroups.has(row.revealRowKey)) {
    state.toggleCollapsedGroup(row.revealRowKey)
  }
}
