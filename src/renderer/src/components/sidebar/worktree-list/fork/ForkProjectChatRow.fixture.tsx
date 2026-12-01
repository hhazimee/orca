import { defineFixture } from '../../../../component-fixtures/component-fixture'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { ForkProjectChatRowView } from './ForkProjectChatRow'
import { ForkWorktreeFoldRowView } from './ForkWorktreeFoldRow'

const INDENT = 28

function thread(args: {
  key: string
  title: string
  minutesAgo: number
  state: AgentPaneThread['currentAgentState']
  unread: boolean
}): AgentPaneThread {
  return {
    paneKey: `fork-fixture-${args.key}`,
    paneTitle: args.title,
    worktree: {
      id: 'fork-fixture',
      repoId: 'fixture-repo',
      path: '/projects/acme-web/checkout',
      head: 'abc123',
      branch: 'checkout',
      isBare: false,
      isMainWorktree: false,
      displayName: 'Checkout',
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
    repo: {
      id: 'fixture-repo',
      path: '/projects/acme-web',
      displayName: 'acme-web',
      badgeColor: 'var(--muted-foreground)',
      addedAt: 0
    },
    tab: {
      id: 'fixture-tab',
      ptyId: null,
      worktreeId: 'fork-fixture',
      title: 'Claude',
      customTitle: null,
      color: null,
      sortOrder: 0,
      createdAt: 0
    },
    agentType: 'claude',
    currentAgentState: args.state,
    currentAgentEntry: null,
    responsePreview: '',
    latestTimestamp: Date.now() - args.minutesAgo * 60_000,
    latestEvent: null,
    events: [],
    unread: args.unread
  }
}

const THREADS = [
  thread({
    key: 'waiting',
    title: 'Approve the migration plan',
    minutesAgo: 1,
    state: 'waiting',
    unread: true
  }),
  thread({
    key: 'working',
    title: 'Fix flaky login test',
    minutesAgo: 4,
    state: 'working',
    unread: false
  }),
  thread({
    key: 'done-unread',
    title: 'Add CSV export',
    minutesAgo: 38,
    state: null,
    unread: true
  }),
  thread({
    key: 'done-read',
    title: 'Explain the cache layer',
    minutesAgo: 190,
    state: null,
    unread: false
  }),
  thread({
    key: 'long',
    title: 'Refactor the sidebar so project chats sit above the worktree cards and stay readable',
    minutesAgo: 3000,
    state: null,
    unread: false
  })
]

export const states = defineFixture({
  width: 300,
  render: () => (
    <div className="space-y-1.5 bg-worktree-sidebar p-1 text-foreground">
      {THREADS.map((entry, index) => (
        <ForkProjectChatRowView
          key={entry.paneKey}
          thread={entry}
          current={index === 1}
          indent={INDENT}
          onOpen={() => {}}
        />
      ))}
      <ForkWorktreeFoldRowView count={12} open={false} indent={INDENT} onToggle={() => {}} />
      <ForkWorktreeFoldRowView count={1} open indent={INDENT} onToggle={() => {}} />
    </div>
  )
})
