// Fork patch: collapse-all keeps a lone top-level folder open so its children stay in view.
import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import { getRenderedProjectCollapseKeys } from '../listing/project-collapse-all'

export function forkProjectCollapseKeys(rows: readonly HostSectionRow[]): string[] {
  const keys = getRenderedProjectCollapseKeys(rows)
  const keySet = new Set(keys)
  const rootKeys = new Set<string>()
  for (const row of rows) {
    if (row.type !== 'header' || !('projectGroupDepth' in row)) {
      continue
    }
    const key = row.collapseKey ?? row.key
    if (keySet.has(key) && (row.projectGroupDepth ?? 0) === 0) {
      rootKeys.add(key)
    }
  }
  const [rootKey] = rootKeys
  // Keep the key while the root is collapsed so the button still offers expand.
  return rootKeys.size === 1 && keys.length > 1 ? keys.filter((key) => key !== rootKey) : keys
}
