import React from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { getActivityThreadWorkspaceTitle } from '@/lib/workspace/activity/activity-thread-display'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { forkAgentStatusLine } from '@/components/activity/sidebar/fork/fork-agent-status-line'
import {
  forkSectionBorderClass,
  forkSectionDotClass
} from '@/components/activity/sidebar/fork/fork-agent-section-tone'
import { formatShortTimeAgo } from '../../../../shared/time-format/short-time-ago'
import type { ForkDashboardSection } from './fork-agent-dashboard-rows'

/** One open chat: title and age, tinted by its section; opens the chat like the Agents list card. */
export function ForkAgentChip({
  thread,
  section,
  now,
  onOpen
}: {
  thread: AgentPaneThread
  section: ForkDashboardSection
  now: number
  onOpen: (thread: AgentPaneThread) => void
}): React.JSX.Element {
  const t = useTranslate()
  const title = thread.paneTitle.trim() || getActivityThreadWorkspaceTitle(thread.worktree)
  const status = forkAgentStatusLine(thread, t)
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => onOpen(thread)}
          aria-label={title}
          className={cn(
            'inline-flex h-6 max-w-56 min-w-0 items-center gap-1.5 rounded-full border bg-transparent px-2 text-xs text-foreground transition-colors outline-none hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring',
            forkSectionBorderClass(section)
          )}
        >
          <span className={cn('size-1.5 shrink-0 rounded-full', forkSectionDotClass(section))} />
          <span className={cn('min-w-0 truncate', thread.unread && 'font-semibold')}>{title}</span>
          <span className="shrink-0 tabular-nums text-muted-foreground">
            {formatShortTimeAgo(thread.latestTimestamp, now)}
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4} className="max-w-80">
        <div className="font-medium">{title}</div>
        <div className={status.needsYou ? 'text-agent-question' : 'opacity-80'}>{status.text}</div>
      </TooltipContent>
    </Tooltip>
  )
}
