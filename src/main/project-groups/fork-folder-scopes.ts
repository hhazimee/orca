// Fork patch: folder grouping rules for nested repo imports, kept out of upstream files so release merges stay clean.

type FolderStats = { directRepoCount: number; totalRepoCount: number }

type ForkFolderScope = {
  relativePath: string
  name: string
  folderPath: string
  parentRelativePath: string | null
}

const byDepth = (left: string, right: string): number =>
  left.split('/').length - right.split('/').length || left.localeCompare(right)

function nearestScopeAbove(relativePath: string, scopes: ReadonlySet<string>): string | null {
  const segments = relativePath.split('/')
  for (let length = segments.length - 1; length > 0; length -= 1) {
    const candidate = segments.slice(0, length).join('/')
    if (scopes.has(candidate)) {
      return candidate
    }
  }
  return null
}

/** A folder groups once it holds 2+ repos (a lone repo lifts into the nearest group); a reposless folder wrapping one group is skipped. */
export function selectForkFolderScopes(
  folderStats: ReadonlyMap<string, FolderStats>,
  toFolderPath: (relativePath: string) => string
): ForkFolderScope[] {
  const scopes = new Set(
    [...folderStats]
      .filter(([relativePath, stats]) => relativePath.length > 0 && stats.totalRepoCount >= 2)
      .map(([relativePath]) => relativePath)
  )
  for (const relativePath of [...scopes].sort(byDepth).toReversed()) {
    const stats = folderStats.get(relativePath)
    if (!stats || stats.directRepoCount > 0) {
      continue
    }
    const children = [...scopes].filter((path) => nearestScopeAbove(path, scopes) === relativePath)
    if (
      children.length === 1 &&
      folderStats.get(children[0])?.totalRepoCount === stats.totalRepoCount
    ) {
      scopes.delete(relativePath)
    }
  }

  return [...scopes].sort(byDepth).map((relativePath) => {
    const parentRelativePath = nearestScopeAbove(relativePath, scopes)
    return {
      relativePath,
      name: parentRelativePath ? relativePath.slice(parentRelativePath.length + 1) : relativePath,
      folderPath: toFolderPath(relativePath),
      parentRelativePath
    }
  })
}
