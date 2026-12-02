// Sample catalog and chats for ForkAgentDashboardView.fixture.tsx, built through the real row model.
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { forkFixtureThread } from '@/components/activity/sidebar/fork/fork-agent-card-data-fixture'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { ProjectGroup } from '../../../../shared/project/groups/project-group-types'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import { folderWorkspaceRepoId } from '../../../../shared/folder-workspaces/folder-workspace-worktree'
import {
  ALL_EXECUTION_HOSTS_SCOPE,
  LOCAL_EXECUTION_HOST_ID
} from '../../../../shared/execution-host/execution-host'
import { buildForkDashboardRows } from './fork-agent-dashboard-rows'

const MIN = 60_000

function group(
  id: string,
  name: string,
  parentPath: string | null,
  tabOrder: number
): ProjectGroup {
  return {
    id,
    name,
    parentPath,
    parentGroupId: null,
    createdFrom: parentPath ? 'folder-scan' : 'manual',
    tabOrder,
    isCollapsed: false,
    color: null,
    createdAt: 0,
    updatedAt: 0
  }
}

function repo(
  id: string,
  displayName: string,
  path: string,
  badgeColor: string,
  projectGroupId: string | null,
  order: number
): Repo {
  return {
    id,
    displayName,
    path,
    badgeColor,
    addedAt: order,
    projectGroupId,
    projectGroupOrder: order
  }
}

export const DASHBOARD_FIXTURE_GROUPS: ProjectGroup[] = [
  group('fx-clients', 'clients', '/work/clients', 0),
  group('fx-tools', 'tools', '/work/tools', 1),
  group('fx-notes', 'notes', '/work/notes', 2)
]

const REPOS = {
  web: repo('fx-acme-web', 'acme-web', '/work/clients/acme/web', '#3b82f6', 'fx-clients', 0),
  api: repo('fx-acme-api', 'acme-api', '/work/clients/acme/api', '#22c55e', 'fx-clients', 1),
  cli: repo('fx-cli-kit', 'cli-kit', '/work/tools/cli-kit', '#a855f7', 'fx-tools', 0),
  dotfiles: repo('fx-dotfiles', 'dotfiles', '/work/dotfiles', '#f97316', null, 3)
}

const FOLDERS: FolderWorkspace[] = [
  {
    id: 'fx-meetings',
    projectGroupId: 'fx-notes',
    name: 'meetings',
    folderPath: '/work/notes/2026/meetings',
    linkedTask: null,
    comment: '',
    isArchived: false,
    isUnread: false,
    isPinned: false,
    sortOrder: 0,
    lastActivityAt: 0,
    createdAt: 0,
    updatedAt: 0
  }
]

type Spec = Parameters<typeof forkFixtureThread>[0]

function chat(spec: Omit<Spec, 'repo'>, owner: Repo | 'notes'): AgentPaneThread {
  const base = forkFixtureThread(spec)
  return owner === 'notes'
    ? {
        ...base,
        worktree: { ...base.worktree, repoId: folderWorkspaceRepoId('fx-notes') }
      }
    : { ...base, repo: owner, worktree: { ...base.worktree, repoId: owner.id } }
}

const THREADS: AgentPaneThread[] = [
  chat(
    {
      id: 'dash-migrate',
      title: 'Run the database migration',
      agent: 'claude',
      state: 'waiting',
      live: true,
      minutesAgo: 1,
      unread: true,
      toolName: 'Bash'
    },
    REPOS.api
  ),
  chat(
    {
      id: 'dash-csv',
      title: 'Add CSV export to reports',
      agent: 'codex',
      state: 'working',
      live: true,
      minutesAgo: 2,
      toolName: 'apply_patch'
    },
    REPOS.api
  ),
  chat(
    {
      id: 'dash-billing',
      title: 'Rename the billing module',
      agent: 'claude',
      state: 'done',
      live: false,
      minutesAgo: 95,
      interrupted: true
    },
    REPOS.api
  ),
  chat(
    {
      id: 'dash-login',
      title: 'Fix flaky login test',
      agent: 'claude',
      state: 'working',
      live: true,
      minutesAgo: 0,
      toolName: 'Bash'
    },
    REPOS.web
  ),
  chat(
    {
      id: 'dash-charts',
      title: 'Pick a chart library for the dashboard',
      agent: 'codex',
      state: 'waiting',
      live: true,
      minutesAgo: 3,
      toolName: 'request_user_input'
    },
    REPOS.web
  ),
  chat(
    {
      id: 'dash-cache',
      title: 'Explain the cache layer',
      agent: 'claude',
      state: 'done',
      live: false,
      minutesAgo: 38
    },
    REPOS.web
  ),
  chat(
    {
      id: 'dash-flags',
      title: 'Parse new CLI flags',
      agent: 'claude',
      state: 'done',
      live: false,
      minutesAgo: 300
    },
    REPOS.cli
  ),
  chat(
    {
      id: 'dash-notes',
      title: 'Summarise meeting notes',
      agent: 'claude',
      state: 'done',
      live: false,
      minutesAgo: 240
    },
    'notes'
  )
]

const ARCHIVED = chat(
  {
    id: 'dash-archived',
    title: 'Old spike: try a new router',
    agent: 'codex',
    state: 'done',
    live: false,
    minutesAgo: 3000
  },
  REPOS.web
)

export const DASHBOARD_FIXTURE_ROWS = buildForkDashboardRows({
  threads: [...THREADS, ARCHIVED],
  archivedAt: { [ARCHIVED.paneKey]: Date.now() - 60 * MIN },
  defaultHostId: LOCAL_EXECUTION_HOST_ID,
  repos: Object.values(REPOS),
  projectGroups: DASHBOARD_FIXTURE_GROUPS,
  folderWorkspaces: FOLDERS,
  projectOrderBy: 'manual',
  worktreesByRepo: null,
  projectGrouping: undefined,
  visibleWorkspaceHostIds: null,
  workspaceHostScope: ALL_EXECUTION_HOSTS_SCOPE
})

export const DASHBOARD_FIXTURE_REPOS: Repo[] = Object.values(REPOS)
