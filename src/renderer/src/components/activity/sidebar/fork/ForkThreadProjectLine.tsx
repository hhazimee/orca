import type React from 'react'
import { RepoMark } from '@/components/repo/RepoMark'
import { useAppStore } from '@/store'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { projectGroupIdFromRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'

/** A card's lead line: project mark and name (when shown), then the branch. */
export function ForkThreadProjectLine({
  thread,
  showProject,
  branch
}: {
  thread: AgentPaneThread
  showProject: boolean
  branch: string | null
}): React.JSX.Element | null {
  const groupId =
    showProject && !thread.repo ? projectGroupIdFromRepoId(thread.worktree.repoId) : null
  const group = useAppStore((s) =>
    groupId ? s.projectGroups.find((entry) => entry.id === groupId) : undefined
  )
  const project = !showProject
    ? null
    : (thread.repo ??
      (group
        ? {
            id: group.id,
            addedAt: group.createdAt,
            displayName: group.name,
            badgeColor: group.color ?? ''
          }
        : null))
  if (!project && !branch) {
    return null
  }
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs leading-5">
      {project ? (
        <>
          <RepoMark repo={project} />
          <span className="min-w-0 shrink-0 truncate font-medium text-foreground/85 max-w-[60%]">
            {project.displayName}
          </span>
        </>
      ) : null}
      {branch ? (
        <span className="min-w-0 truncate text-muted-foreground" title={branch}>
          {branch}
        </span>
      ) : null}
    </span>
  )
}
