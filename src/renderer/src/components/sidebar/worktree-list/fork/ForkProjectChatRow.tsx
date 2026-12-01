import React from 'react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useNow } from '@/lib/window-activity/use-now'
import { getActivityThreadWorkspaceTitle } from '@/lib/workspace/activity/activity-thread-display'
import {
  activityThreadStatusId,
  threadAgentStateLabel
} from '@/components/activity/threads/activity-thread-presentation'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { formatShortTimeAgo } from '../../../../../../shared/time-format/short-time-ago'

export function forkChatDotClass(thread: AgentPaneThread): string {
  switch (activityThreadStatusId(thread)) {
    case 'waiting':
    case 'blocked':
    case 'permission':
      return 'bg-agent-question'
    case 'working':
    case 'monitoring':
      return 'bg-status-success'
    case 'done':
    case 'idle':
      return thread.unread ? 'bg-muted-foreground' : 'bg-muted-foreground/40'
    case 'failed':
    case 'interrupted':
    case 'unconfirmed':
    case 'unverifiable':
      return 'bg-muted-foreground'
  }
}

type ForkProjectChatRowViewProps = {
  thread: AgentPaneThread
  current: boolean
  indent: number
  onOpen: (thread: AgentPaneThread) => void
}

export const ForkProjectChatRowView = React.memo(function ForkProjectChatRowView({
  thread,
  current,
  indent,
  onOpen
}: ForkProjectChatRowViewProps): React.JSX.Element {
  const t = useTranslate()
  const now = useNow(30_000)
  const title = thread.paneTitle.trim() || getActivityThreadWorkspaceTitle(thread.worktree)
  return (
    <button
      type="button"
      className="worktree-agent-row-hover flex h-6 w-full min-w-0 items-center gap-2 rounded-sm pr-2 text-left text-[13px] text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      style={{ paddingLeft: indent }}
      data-focused-agent-pane={current ? 'true' : undefined}
      aria-current={current ? 'true' : undefined}
      onClick={() => onOpen(thread)}
    >
      <span
        role="img"
        aria-label={threadAgentStateLabel(thread, t)}
        className={cn('size-2 shrink-0 rounded-full', forkChatDotClass(thread))}
      />
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {thread.unread ? <span className="size-1.5 shrink-0 rounded-full bg-unread" /> : null}
      <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">
        {formatShortTimeAgo(thread.latestTimestamp, now)}
      </span>
    </button>
  )
})
