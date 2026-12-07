// Fork patch: non-git folder candidates from the nested scan stay hidden unless the user opts in.
import {
  useCallback,
  useMemo,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction
} from 'react'
import type { NestedRepoScanResult } from '../../../../../../shared/project/groups/project-group-types'

const STORAGE_KEY = 'orca.fork.nestedImport.includeFolders'
const listeners = new Set<() => void>()
let includeFolders = readStoredPreference()
const hiddenFolderCounts = new WeakMap<NestedRepoScanResult, number>()

function readStoredPreference(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export function getForkIncludeFolderCandidates(): boolean {
  return includeFolders
}

export function setForkIncludeFolderCandidates(value: boolean): void {
  includeFolders = value
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value))
  } catch {}
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useForkIncludeFolderCandidates(): boolean {
  return useSyncExternalStore(subscribe, getForkIncludeFolderCandidates)
}

export function withForkFolderCandidateVisibility(
  scan: NestedRepoScanResult,
  include = includeFolders
): NestedRepoScanResult {
  const repos = include ? scan.repos : scan.repos.filter((repo) => repo.kind !== 'folder')
  if (repos.length === scan.repos.length) {
    return scan
  }
  const visible = { ...scan, repos }
  hiddenFolderCounts.set(visible, scan.repos.length - repos.length)
  return visible
}

/** Folder candidates in the scan, shown or hidden. */
export function getForkFolderCandidateCount(scan: NestedRepoScanResult): number {
  return (
    scan.repos.filter((repo) => repo.kind === 'folder').length + (hiddenFolderCounts.get(scan) ?? 0)
  )
}

/** Hides folder candidates and their selection; hidden selections survive so toggling back restores them. */
export function useForkFolderCandidateView(args: {
  scan: NestedRepoScanResult | null
  selectedPaths: Set<string>
  setSelectedPaths: Dispatch<SetStateAction<Set<string>>>
}): {
  nestedScan: NestedRepoScanResult | null
  nestedSelectedPaths: Set<string>
  setNestedSelectedPaths: Dispatch<SetStateAction<Set<string>>>
} {
  const { scan, selectedPaths, setSelectedPaths } = args
  const include = useForkIncludeFolderCandidates()
  const visibleScan = useMemo(
    () => (scan ? withForkFolderCandidateVisibility(scan, include) : null),
    [scan, include]
  )
  const hiddenPaths = useMemo(() => {
    if (!scan || include) {
      return new Set<string>()
    }
    return new Set(scan.repos.filter((repo) => repo.kind === 'folder').map((repo) => repo.path))
  }, [scan, include])
  const visibleSelectedPaths = useMemo(
    () =>
      hiddenPaths.size === 0
        ? selectedPaths
        : new Set([...selectedPaths].filter((path) => !hiddenPaths.has(path))),
    [hiddenPaths, selectedPaths]
  )
  const setVisibleSelectedPaths = useCallback<Dispatch<SetStateAction<Set<string>>>>(
    (action) => {
      setSelectedPaths((previous) => {
        if (hiddenPaths.size === 0) {
          return typeof action === 'function' ? action(previous) : action
        }
        const visiblePrevious = new Set([...previous].filter((path) => !hiddenPaths.has(path)))
        const next = typeof action === 'function' ? action(visiblePrevious) : action
        return new Set([...next, ...[...previous].filter((path) => hiddenPaths.has(path))])
      })
    },
    [hiddenPaths, setSelectedPaths]
  )
  return {
    nestedScan: visibleScan,
    nestedSelectedPaths: visibleSelectedPaths,
    setNestedSelectedPaths: setVisibleSelectedPaths
  }
}
