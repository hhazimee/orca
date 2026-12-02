// Fork patch: collapse folds one level per click (projects first, then folders deepest first); expand opens the shallowest.
import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import {
  isProjectGroupHeaderKey,
  isProjectSectionGroupKey
} from '../../../../../../shared/sidebar-list/sections/group-keys'

type LevelHeader = { key: string; level: number }

// Projects sit below every folder, so they rank deepest.
const PROJECT_LEVEL = Number.MAX_SAFE_INTEGER

function levelHeaders(rows: readonly HostSectionRow[]): LevelHeader[] {
  const seen = new Set<string>()
  const headers: LevelHeader[] = []
  for (const row of rows) {
    if (row.type !== 'header' || !('projectGroupDepth' in row)) {
      continue
    }
    const key = row.collapseKey ?? row.key
    if (seen.has(key) || !isProjectSectionGroupKey(key)) {
      continue
    }
    seen.add(key)
    headers.push({
      key,
      level: isProjectGroupHeaderKey(key) ? (row.projectGroupDepth ?? 0) : PROJECT_LEVEL
    })
  }
  return headers
}

function pickLevel(headers: LevelHeader[], pick: (levels: number[]) => number): string[] {
  if (headers.length === 0) {
    return []
  }
  const level = pick(headers.map((header) => header.level))
  return headers.filter((header) => header.level === level).map((header) => header.key)
}

export function nextCollapseLevelKeys(
  rows: readonly HostSectionRow[],
  collapsed: ReadonlySet<string>
): string[] {
  const headers = levelHeaders(rows)
  const roots = headers.filter((header) => header.level === 0)
  // A lone top-level folder stays open so its children remain in view.
  const lone = roots.length === 1 && headers.length > 1 ? roots[0].key : null
  const open = headers.filter((header) => !collapsed.has(header.key) && header.key !== lone)
  return pickLevel(open, (levels) => Math.max(...levels))
}

export function nextExpandLevelKeys(
  rows: readonly HostSectionRow[],
  collapsed: ReadonlySet<string>
): string[] {
  const shut = levelHeaders(rows).filter((header) => collapsed.has(header.key))
  return pickLevel(shut, (levels) => Math.min(...levels))
}
