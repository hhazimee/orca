import { useMemo } from 'react'
import { useAppStore } from '@/store'
import { useAgentPaneThreadsDefaultHostId } from '@/components/activity/threads/use-agent-pane-thread-store-data'
import {
  useForkAgentsViewHydrated,
  useForkArchivedAt
} from '@/components/activity/sidebar/fork/fork-agents-view-store'
import { useForkAllThreads } from '@/components/sidebar/worktree-list/fork/fork-project-chat-index'
import { getProjectHostSetupProjectionFromState } from '@/store/projects/project-host-setup-selector'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { buildForkDashboardRows, type ForkDashboardRow } from './fork-agent-dashboard-rows'

const NO_GROUPS: never[] = []
const NO_FOLDERS: never[] = []

/** Live dashboard rows from the shared Activity projection and the sidebar's catalog; no polling. */
export function useForkAgentDashboardRows(): { rows: ForkDashboardRow[]; hydrated: boolean } {
  const threads = useForkAllThreads()
  const archivedAt = useForkArchivedAt()
  const hydrated = useForkAgentsViewHydrated()
  const defaultHostId = useAgentPaneThreadsDefaultHostId()
  const repos = useAppStore((s) => s.repos)
  const projectGroups = useAppStore((s) => s.projectGroups ?? NO_GROUPS)
  const folderWorkspaces = useAppStore((s) => selectFolderWorkspaces(s) ?? NO_FOLDERS)
  const projectOrderBy = useAppStore((s) => s.projectOrderBy)
  const projection = useAppStore(getProjectHostSetupProjectionFromState)
  const visibleWorkspaceHostIds = useAppStore((s) => s.visibleWorkspaceHostIds)
  const workspaceHostScope = useAppStore((s) => s.workspaceHostScope)
  // Worktree activity only orders projects under 'recent'; skip its churn otherwise.
  const worktreesByRepo = useAppStore((s) =>
    s.projectOrderBy === 'recent' ? selectWorktreesByRepo(s) : null
  )

  const projectGrouping = useMemo(
    () => ({ projects: projection.projects, projectHostSetups: projection.setups }),
    [projection]
  )
  const rows = useMemo(
    () =>
      buildForkDashboardRows({
        threads,
        archivedAt,
        defaultHostId,
        repos,
        projectGroups,
        folders: folderWorkspaces,
        projectOrderBy,
        repoWorktrees: worktreesByRepo,
        projectGrouping,
        visibleWorkspaceHostIds,
        workspaceHostScope
      }),
    [
      threads,
      archivedAt,
      defaultHostId,
      repos,
      projectGroups,
      folderWorkspaces,
      projectOrderBy,
      worktreesByRepo,
      projectGrouping,
      visibleWorkspaceHostIds,
      workspaceHostScope
    ]
  )
  return { rows, hydrated }
}
