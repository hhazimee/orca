import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  getWorktreeExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'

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
