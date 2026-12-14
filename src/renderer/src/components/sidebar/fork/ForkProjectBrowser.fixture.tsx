import { useAppStore } from '@/store'
import { defineFixture } from '../../../component-fixtures/component-fixture'
import {
  FIXTURE_REPO,
  MINUTE,
  makeWorktree,
  seedWorkspaces,
  type WorkspaceSeed
} from '../worktree-card-slot-fixture-seeds'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { ProjectGroup } from '../../../../../shared/project/groups/project-group-types'
import type { FolderWorkspace } from '../../../../../shared/folder-workspaces/folder-workspace-types'
import { ForkProjectBrowser } from './ForkProjectBrowser'

// Synthetic data only.
const now = Date.now()

function group(
  id: string,
  name: string,
  parentPath: string | null,
  parentGroupId: string | null = null
): ProjectGroup {
  return {
    id,
    name,
    parentPath,
    parentGroupId,
    createdFrom: 'manual',
    tabOrder: 0,
    isCollapsed: false,
    color: null,
    createdAt: 0,
    updatedAt: 0
  }
}

function repo(id: string, displayName: string, projectGroupId: string | null): Repo {
  return { id, path: `/work/${id}`, displayName, badgeColor: '#737373', addedAt: 0, projectGroupId }
}

function folder(id: string, name: string, minutesAgo: number): FolderWorkspace {
  return {
    id,
    projectGroupId: 'group-studio',
    name,
    folderPath: `/work/studio/${name}`,
    linkedTask: null,
    comment: '',
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: now - minutesAgo * MINUTE,
    createdAt: 0,
    updatedAt: 0
  }
}

const seeds: WorkspaceSeed[] = [
  {
    id: 'browser-orca-checkout',
    name: 'checkout-flow',
    agents: [{ agentType: 'claude', state: 'working', minutesAgo: 1, prompt: 'Fix the cart' }],
    lastActivityMinutesAgo: 2
  },
  { id: 'browser-orca-search', name: 'search-index', agents: [], lastActivityMinutesAgo: 180 },
  { id: 'browser-orca-main', name: 'main', agents: [], lastActivityMinutesAgo: 60 * 26 }
]

const otherWorktrees = [
  ['repo-billing', 'billing-api', 'invoice-export', 45],
  ['repo-billing', 'billing-api', 'main', 60 * 50],
  ['repo-docs', 'docs-site', 'main', 60 * 24 * 6]
].map(([repoId, repoName, name, minutesAgo]) => ({
  ...makeWorktree({ id: `browser-${repoId}-${name}`, name: String(name), agents: [] }, now),
  repoId: String(repoId),
  path: `/work/${repoName}/${name}`,
  branch: `refs/heads/${name}`,
  lastActivityAt: now - Number(minutesAgo) * MINUTE
}))

function seedBrowser(): void {
  useAppStore.setState({
    repos: [
      { ...FIXTURE_REPO, displayName: 'orca', projectGroupId: 'group-clients' },
      repo('repo-billing', 'billing-api', 'group-clients'),
      repo('repo-docs', 'docs-site', null),
      repo('repo-sandbox', 'sandbox', null),
      { ...repo('repo-hidden', 'old-prototype', null), hiddenAt: 1 }
    ],
    projectGroups: [
      group('group-work', 'Work', '/work'),
      group('group-studio', 'Studio', '/work/studio', 'group-work'),
      group('group-clients', 'Clients', null, 'group-work')
    ],
    folderWorkspaces: [folder('folder-notes', 'notes', 20), folder('folder-assets', 'assets', 600)],
    worktreesByRepo: {
      'repo-billing': otherWorktrees.filter((row) => row.repoId === 'repo-billing'),
      'repo-docs': otherWorktrees.filter((row) => row.repoId === 'repo-docs')
    }
  })
  seedWorkspaces(seeds, now)
}

function Frame() {
  return (
    <div className="flex h-[460px] flex-col bg-worktree-sidebar pt-2 text-worktree-sidebar-foreground">
      <ForkProjectBrowser />
    </div>
  )
}

export const projects = defineFixture({
  width: 280,
  setup: seedBrowser,
  render: () => <Frame />,
  interact: (frame) => {
    const row = [...frame.querySelectorAll<HTMLButtonElement>('[data-fork-project-row]')].find(
      (button) => button.textContent?.includes('orca')
    )
    row?.click()
  }
})

export const collapsed = defineFixture({ ...projects, interact: undefined })

export const searching = defineFixture({
  ...projects,
  interact: async (frame) => {
    const input = frame.querySelector<HTMLInputElement>('input')
    if (!input) {
      return
    }
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, 'bill')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((resolve) => requestAnimationFrame(resolve))
  }
})

export const focusedRow = defineFixture({
  ...projects,
  interact: (frame) => {
    const row = [...frame.querySelectorAll<HTMLButtonElement>('[data-fork-project-row]')].find(
      (button) => button.textContent?.includes('billing-api')
    )
    row?.focus()
  }
})

export const groupFolded = defineFixture({
  ...projects,
  interact: (frame) => {
    projects.interact?.(frame)
    frame.querySelector<HTMLButtonElement>('h3 button')?.click()
  }
})

// Two "Collapse one level" clicks: the open project closes, then the innermost groups fold.
export const levelCollapsed = defineFixture({
  ...projects,
  interact: async (frame) => {
    projects.interact?.(frame)
    for (let click = 0; click < 2; click++) {
      await new Promise((resolve) => setTimeout(resolve, 50))
      frame.querySelector<HTMLButtonElement>('button[aria-label="Collapse one level"]')?.click()
    }
  }
})
