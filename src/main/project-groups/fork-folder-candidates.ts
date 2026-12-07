// Fork patch: non-git project folders found by the nested repo scan, kept out of upstream files.
import type {
  NestedRepoCandidate,
  NestedRepoScanResult
} from '../../shared/project/groups/project-group-types'
import type { NestedRepoDirectoryEntry } from './nested-repo-scan-rules'

const OS_METADATA_FILES = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini'])

type FolderNode = {
  parentPath: string
  depth: number
  displayName: string
  traversed: boolean
  read: boolean
  hasEntries: boolean
  childPaths: string[]
}

/**
 * Records what the BFS saw, then picks non-hidden folders with content and no repo beneath them whose parent
 * is the selected root or directly holds a repo. Unread subtrees disqualify, so cut-short scans stay safe.
 */
export function createForkFolderCandidateTracker(rootPath: string) {
  const nodes = new Map<string, FolderNode>()
  const repoParents = new Set<string>()
  const hasRepoBeneath = new Set<string>()
  const rootChildren: string[] = []

  const isComplete = (path: string): boolean => {
    const node = nodes.get(path)
    if (!node?.read) {
      return false
    }
    return node.childPaths.every((child) => !nodes.get(child)?.traversed || isComplete(child))
  }

  return {
    noteRead(path: string, entries: readonly NestedRepoDirectoryEntry[]): void {
      const node = nodes.get(path)
      if (node) {
        node.read = true
        node.hasEntries = entries.some((entry) => !OS_METADATA_FILES.has(entry.name))
      }
    },
    noteFolder(
      parentPath: string,
      path: string,
      depth: number,
      displayName: string,
      traversed: boolean
    ) {
      nodes.set(path, {
        parentPath,
        depth,
        displayName,
        traversed,
        read: false,
        hasEntries: false,
        childPaths: []
      })
      if (parentPath === rootPath) {
        rootChildren.push(path)
      } else {
        nodes.get(parentPath)?.childPaths.push(path)
      }
    },
    noteRepo(parentPath: string): void {
      repoParents.add(parentPath)
      let path: string | undefined = parentPath
      while (path !== undefined && !hasRepoBeneath.has(path)) {
        hasRepoBeneath.add(path)
        path = nodes.get(path)?.parentPath
      }
    },
    collect(): NestedRepoCandidate[] {
      if (repoParents.size === 0) {
        return []
      }
      const candidates: NestedRepoCandidate[] = []
      const consider = (path: string): void => {
        const node = nodes.get(path)
        if (
          node &&
          node.hasEntries &&
          !node.displayName.startsWith('.') &&
          !hasRepoBeneath.has(path) &&
          isComplete(path)
        ) {
          candidates.push({
            path,
            displayName: node.displayName,
            depth: node.depth,
            kind: 'folder'
          })
        }
      }
      rootChildren.forEach(consider)
      for (const parentPath of repoParents) {
        if (parentPath !== rootPath) {
          nodes.get(parentPath)?.childPaths.forEach(consider)
        }
      }
      return candidates
    }
  }
}

export function isForkFolderCandidate(
  scan: Pick<NestedRepoScanResult, 'repos'>,
  path: string
): boolean {
  return scan.repos.some((candidate) => candidate.path === path && candidate.kind === 'folder')
}
