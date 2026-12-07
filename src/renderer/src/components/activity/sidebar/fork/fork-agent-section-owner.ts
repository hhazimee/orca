import { useMemo } from 'react'
import { useAppStore } from '@/store'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import type { ExecutionHostId } from '../../../../../../shared/execution-host/execution-host'
import { getRuntimePathBasename } from '../../../../../../shared/file-access/cross-platform-path'
import { projectGroupIdFromRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { ForkAgentsGroupBy } from '../../../../../../shared/orca-profiles/fork-agents-view-state'
import type { ForkAgentSectionOwner } from './fork-agent-owner-sections'
import { forkThreadProjectKey } from './fork-agents-project-key'

/** Resolves a thread to its project, or to its sidebar project group when grouping by group. */
export function useForkAgentSectionOwner(
  groupBy: ForkAgentsGroupBy,
  defaultHostId: ExecutionHostId
): (thread: AgentPaneThread) => ForkAgentSectionOwner {
  const projectGroups = useAppStore((s) => s.projectGroups)
  return useMemo(() => {
    const groupNames = new Map(projectGroups.map((group) => [group.id, group.name]))
    const projectOwner = (thread: AgentPaneThread): ForkAgentSectionOwner => {
      const folderGroupId = thread.repo ? null : projectGroupIdFromRepoId(thread.worktree.repoId)
      const label =
        thread.repo?.displayName ??
        (folderGroupId ? groupNames.get(folderGroupId) : undefined) ??
        getRuntimePathBasename(thread.worktree.path)
      return { key: `project:${forkThreadProjectKey(thread, defaultHostId)}`, label }
    }
    if (groupBy !== 'group') {
      return projectOwner
    }
    return (thread) => {
      const groupId =
        thread.repo?.projectGroupId ?? projectGroupIdFromRepoId(thread.worktree.repoId)
      const name = groupId ? groupNames.get(groupId) : undefined
      // A project outside every group stands as its own section.
      return groupId && name ? { key: `group:${groupId}`, label: name } : projectOwner(thread)
    }
  }, [projectGroups, groupBy, defaultHostId])
}
