// Sample threads for ForkAgentCard.fixture.tsx: one per status line, a folder workspace and an archived chat.
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import type { ProjectGroup } from '../../../../../../shared/project/groups/project-group-types'
import type {
  AgentStatusEntry,
  AgentStatusState,
  AgentType
} from '../../../../../../shared/agent-status/contracts/agent-status-types'

const MIN = 60_000

const REPOS = {
  web: {
    id: 'fork-repo-web',
    path: '/projects/acme-web',
    displayName: 'acme-web',
    badgeColor: '#3b82f6',
    addedAt: 0
  },
  api: {
    id: 'fork-repo-api',
    path: '/projects/acme-api',
    displayName: 'acme-api',
    badgeColor: '#22c55e',
    addedAt: 0
  }
} as const

export const FORK_FIXTURE_PROJECT_GROUPS: ProjectGroup[] = [
  {
    id: 'fork-group-notes',
    name: 'notes',
    parentPath: null,
    parentGroupId: null,
    createdFrom: 'manual',
    tabOrder: 0,
    isCollapsed: false,
    color: null,
    createdAt: 0,
    updatedAt: 0
  }
]

type Spec = {
  id: string
  title: string
  agent: AgentType
  state: AgentStatusState
  live: boolean
  minutesAgo: number
  unread?: boolean
  toolName?: string
  interrupted?: boolean
  repo?: keyof typeof REPOS
  branch?: string
  /** Shares another spec's workspace. */
  workspace?: string
}

export function forkFixtureThread(spec: Spec): AgentPaneThread {
  const paneKey = `chat:fork-${spec.id}`
  const at = Date.now() - spec.minutesAgo * MIN
  const entry: AgentStatusEntry = {
    state: spec.state,
    prompt: '',
    updatedAt: at,
    stateStartedAt: at,
    paneKey,
    stateHistory: [],
    agentType: spec.agent,
    ...(spec.toolName ? { toolName: spec.toolName } : {}),
    ...(spec.interrupted ? { interrupted: true } : {})
  }
  const repo = spec.repo ? REPOS[spec.repo] : null
  const liveState =
    spec.live && (spec.state === 'working' || spec.state === 'waiting' || spec.state === 'blocked')
      ? spec.state
      : null
  return {
    paneKey,
    paneTitle: spec.title,
    worktree: {
      id: `fork-wt-${spec.workspace ?? spec.id}`,
      repoId: repo ? repo.id : 'folder-workspace:fork-group-notes',
      path: `/projects/${spec.id}`,
      head: '',
      branch: spec.branch ?? '',
      isBare: false,
      isMainWorktree: false,
      displayName: spec.branch ?? 'notes',
      comment: '',
      linkedIssue: null,
      linkedPR: null,
      linkedLinearIssue: null,
      isArchived: false,
      isUnread: false,
      isPinned: false,
      sortOrder: 0,
      lastActivityAt: 0
    },
    repo,
    tab: {
      id: `fork-tab-${spec.id}`,
      ptyId: null,
      worktreeId: `fork-wt-${spec.id}`,
      title: spec.agent,
      customTitle: null,
      color: null,
      sortOrder: 0,
      createdAt: 0
    },
    agentType: spec.agent,
    currentAgentState: liveState,
    currentAgentEntry: liveState ? entry : null,
    ...(liveState ? {} : { paneEntry: entry }),
    responsePreview: '',
    latestTimestamp: at,
    latestEvent: null,
    events: [],
    unread: spec.unread ?? false
  }
}

export const FORK_FIXTURE_THREADS = {
  approval: forkFixtureThread({
    id: 'approval',
    title: 'Run the database migration',
    agent: 'claude',
    state: 'waiting',
    live: true,
    minutesAgo: 1,
    unread: true,
    toolName: 'Bash',
    repo: 'api',
    branch: 'db-migration'
  }),
  answer: forkFixtureThread({
    id: 'answer',
    title: 'Pick a chart library for the dashboard',
    agent: 'codex',
    state: 'waiting',
    live: true,
    minutesAgo: 3,
    toolName: 'request_user_input',
    repo: 'web',
    branch: 'dashboard-charts'
  }),
  shell: forkFixtureThread({
    id: 'shell',
    title: 'Fix flaky login test',
    agent: 'claude',
    state: 'working',
    live: true,
    minutesAgo: 0,
    toolName: 'Bash',
    repo: 'web',
    branch: 'fix-login-test'
  }),
  editing: forkFixtureThread({
    id: 'editing',
    title: 'Add CSV export to reports',
    agent: 'codex',
    state: 'working',
    live: true,
    minutesAgo: 2,
    toolName: 'apply_patch',
    repo: 'api',
    branch: 'db-migration',
    workspace: 'approval'
  }),
  done: forkFixtureThread({
    id: 'done',
    title: 'Explain the cache layer',
    agent: 'claude',
    state: 'done',
    live: false,
    minutesAgo: 38,
    unread: true,
    repo: 'web',
    branch: 'main'
  }),
  stopped: forkFixtureThread({
    id: 'stopped',
    title: 'Rename the billing module',
    agent: 'claude',
    state: 'done',
    live: false,
    minutesAgo: 95,
    interrupted: true,
    repo: 'api',
    branch: 'billing-rename'
  }),
  folder: forkFixtureThread({
    id: 'folder',
    title: 'Summarise meeting notes',
    agent: 'claude',
    state: 'done',
    live: false,
    minutesAgo: 240
  }),
  archived: forkFixtureThread({
    id: 'archived',
    title: 'Old spike: try a new router',
    agent: 'codex',
    state: 'done',
    live: false,
    minutesAgo: 3000,
    repo: 'web',
    branch: 'router-spike'
  })
}

export const FORK_FIXTURE_ARCHIVED_AT: Record<string, number> = {
  [FORK_FIXTURE_THREADS.archived.paneKey]: Date.now() - 60 * MIN
}
