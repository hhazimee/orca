import { useAppStore } from '@/store'
import { getIndexedRepoMap } from '@/store/repos/repository-catalog-index'
import { findIndexedRepoOwnerForHost } from '@/lib/workspace/ownership/repo-owner-index'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  getWorktreeExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { isFloatingWorkspaceId } from '../../../../../../shared/workspace/identity/floating-workspace-worktree'
import { projectGroupIdFromRepoId } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import type { AppState } from '@/store/types'

/** Repo ids repeat across hosts, so a project is a host plus a repo id (or folder project group id). */
export function forkProjectKey(hostId: ExecutionHostId, repoId: string): string {
  return `${hostId}\n${repoId}`
}

// Folder workspaces have no repo; their worktree.repoId names the project group.
export function forkThreadProjectKey(
  thread: {
    worktree: Pick<Worktree, 'hostId' | 'repoId'>
    repo: Pick<Repo, 'connectionId' | 'executionHostId'> | null
  },
  defaultHostId: ExecutionHostId
): string {
  return forkProjectKey(
    getWorktreeExecutionHostId(thread.worktree, thread.repo ?? undefined, defaultHostId),
    thread.worktree.repoId
  )
}

function resolveActiveProject(s: AppState): { worktree: Worktree; repo: Repo | null } | null {
  const worktreeId = s.activeWorktreeId
  if (!worktreeId || isFloatingWorkspaceId(worktreeId)) {
    return null
  }
  const activeHostId = s.activeWorkspaceExecutionHostId ?? undefined
  const worktree = s.getKnownWorktreeById(worktreeId, activeHostId)
  if (!worktree) {
    return null
  }
  const repo =
    (activeHostId ? findIndexedRepoOwnerForHost(s.repos, worktree.repoId, activeHostId) : null) ??
    getIndexedRepoMap(s.repos).get(worktree.repoId)
  return { worktree, repo: repo ?? null }
}

/** The active worktree's or folder workspace's project, resolved the way Activity resolves a thread's owner. */
export function useForkActiveProjectKey(defaultHostId: ExecutionHostId): string | null {
  return useAppStore((s) => {
    const active = resolveActiveProject(s)
    return active ? forkThreadProjectKey(active, defaultHostId) : null
  })
}

/** Display name of the active project: the repo's, or the folder project group's. */
export function useForkActiveProjectName(): string | null {
  return useAppStore((s) => {
    const active = resolveActiveProject(s)
    if (!active) {
      return null
    }
    if (active.repo) {
      return active.repo.displayName
    }
    const groupId = projectGroupIdFromRepoId(active.worktree.repoId)
    return s.projectGroups.find((group) => group.id === groupId)?.name ?? null
  })
}
