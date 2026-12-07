// Fork patch: imports a scanned non-git folder as a folder project, the same record a manual add makes.
import { realpath } from 'node:fs/promises'
import type {
  ProjectGroup,
  ProjectGroupImportProjectResult
} from '../../shared/project/groups/project-group-types'
import type { Repo } from '../../shared/repository/repo-types'
import { normalizeRuntimePathForComparison } from '../../shared/file-access/cross-platform-path'
import { getNextProjectGroupOrder } from '../../shared/project/groups/project-groups'
import { LOCAL_EXECUTION_HOST_ID } from '../../shared/execution-host/execution-host'
import { getRepoName } from '../git/repositories/repository-name'
import { detectRepoLocalMetadata } from '../repository-icons/repo-icon-autodetect'
import { createLocalProjectRecord } from '../workspaces/catalog/local-project-record'

export async function importForkFolderCandidate(args: {
  path: string
  group: ProjectGroup | undefined
  importedProjectIdsByPath: Map<string, string>
  getRepos: () => Repo[]
  /** Rows on this host that may own the path. */
  isHostRow: (repo: Repo) => boolean
  addRepo: (repo: Repo) => Promise<void> | void
  moveProjectToGroup: (repo: Repo, groupId: string) => void
}): Promise<ProjectGroupImportProjectResult> {
  const pathKey = normalizeRuntimePathForComparison(args.path)
  const alreadyImported = args.importedProjectIdsByPath.get(pathKey)
  if (alreadyImported) {
    return { path: args.path, projectId: alreadyImported, status: 'already-known' }
  }
  const resolvedKey = await realpath(args.path)
    .then(normalizeRuntimePathForComparison)
    .catch(() => null)
  const existing = args.getRepos().find((repo) => {
    if (!args.isHostRow(repo)) {
      return false
    }
    const repoKey = normalizeRuntimePathForComparison(repo.path)
    return repoKey === pathKey || (resolvedKey !== null && repoKey === resolvedKey)
  })
  if (existing) {
    if (args.group && existing.projectGroupId !== args.group.id) {
      args.moveProjectToGroup(existing, args.group.id)
    }
    args.importedProjectIdsByPath.set(pathKey, existing.id)
    return { path: args.path, projectId: existing.id, status: 'already-known' }
  }
  const detected = await detectRepoLocalMetadata({
    repoPath: args.path,
    kind: 'folder',
    executionHostId: LOCAL_EXECUTION_HOST_ID
  })
  const repo: Repo = {
    ...createLocalProjectRecord({
      path: args.path,
      kind: 'folder',
      displayName: getRepoName(args.path),
      detected
    }),
    ...(args.group
      ? {
          projectGroupId: args.group.id,
          projectGroupOrder: getNextProjectGroupOrder(args.getRepos(), args.group.id)
        }
      : {})
  }
  await args.addRepo(repo)
  args.importedProjectIdsByPath.set(pathKey, repo.id)
  return { path: args.path, projectId: repo.id, status: 'imported' }
}
