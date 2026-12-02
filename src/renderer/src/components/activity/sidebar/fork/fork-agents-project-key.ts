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

/** The active worktree's or folder workspace's project, resolved the way Activity resolves a thread's owner. */
export function useForkActiveProjectKey(defaultHostId: ExecutionHostId): string | null {
  return useAppStore((s) => {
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
    return forkThreadProjectKey({ worktree, repo: repo ?? null }, defaultHostId)
  })
}
