import { describe, expect, it } from 'vitest'
import { scanNestedRepos } from './nested-repo-discovery'
import type { NestedRepoScanFilesystem } from './nested-repo-scan-rules'

type Tree = { [name: string]: Tree | 'file' | 'git' }

function memoryFilesystem(root: Tree): NestedRepoScanFilesystem {
  const find = (path: string): Tree | 'file' | 'git' | undefined => {
    let node: Tree | 'file' | 'git' | undefined = root
    for (const segment of path.split('/').filter(Boolean).slice(1)) {
      node = typeof node === 'object' ? node[segment] : undefined
    }
    return node
  }
  return {
    readDirectory: async (path) => {
      const node = find(path)
      if (typeof node !== 'object') {
        throw new Error(`ENOTDIR ${path}`)
      }
      return Object.entries(node).map(([name, child]) => ({
        name,
        isDirectory: child !== 'file'
      }))
    },
    joinPath: (parent, child) => `${parent}/${child}`,
    basename: (path) => path.split('/').pop() ?? path,
    hasGitMarker: (path) => find(path) === 'git',
    isSelectedPathGitRepo: () => false
  }
}

async function folderCandidates(tree: Tree): Promise<string[]> {
  const scan = await scanNestedRepos({ path: '/root', filesystem: memoryFilesystem(tree) })
  return scan.repos
    .filter((repo) => repo.kind === 'folder')
    .map((repo) => repo.path)
    .sort()
}

describe('scanNestedRepos folder candidates', () => {
  it('keeps non-empty repo-free folders under the root or beside a repo', async () => {
    const candidates = await folderCandidates({
      petals: 'git',
      'petals-orchestrator': { 'main.ts': 'file', src: { 'a.ts': 'file' } },
      'action-cache': { 'cache.json': 'file' },
      'petals-ecom': {},
      junk: { '.DS_Store': 'file' },
      '.cache-tool': { 'state.json': 'file' },
      org: {
        api: 'git',
        notes: { 'readme.md': 'file', inner: { 'x.md': 'file' } },
        tools: { deep: 'git', scripts: { 'run.sh': 'file' } }
      }
    })
    expect(candidates).toEqual([
      '/root/action-cache',
      '/root/org/notes',
      '/root/org/tools/scripts',
      '/root/petals-orchestrator'
    ])
  })

  it('finds no folder candidates when the scan finds no repo', async () => {
    expect(await folderCandidates({ docs: { 'a.md': 'file' } })).toEqual([])
  })
})
