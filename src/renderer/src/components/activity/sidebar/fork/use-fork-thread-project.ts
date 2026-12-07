import { useAppStore } from '@/store'
import type { RepoMarkRepo } from '@/components/repo/RepoMark'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import type { ProjectGroup } from '../../../../../../shared/project/groups/project-group-types'
import { projectGroupIdFromRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'

export function forkProjectGroupMark(group: ProjectGroup): RepoMarkRepo {
  return {
    id: group.id,
    addedAt: group.createdAt,
    displayName: group.name,
    badgeColor: group.color ?? ''
  }
}

/** The mark and name a thread's project shows; folder workspaces resolve through their group. */
export function useForkThreadProject(thread: AgentPaneThread | null): RepoMarkRepo | null {
  const groupId = thread && !thread.repo ? projectGroupIdFromRepoId(thread.worktree.repoId) : null
  const group = useAppStore((s) =>
    groupId ? s.projectGroups.find((entry) => entry.id === groupId) : undefined
  )
  if (!thread) {
    return null
  }
  return thread.repo ?? (group ? forkProjectGroupMark(group) : null)
}
