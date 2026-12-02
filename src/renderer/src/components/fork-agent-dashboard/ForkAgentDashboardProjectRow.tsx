import React from 'react'
import { cn } from '@/lib/class-names'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { forkSectionTextClass } from '@/components/activity/sidebar/fork/fork-agent-section-tone'
import { formatShortTimeAgo } from '../../../../shared/time-format/short-time-ago'
import { ForkAgentChip } from './ForkAgentChip'
import { ForkProjectMark } from './ForkProjectMark'
import { FORK_DASHBOARD_SECTIONS, type ForkDashboardProjectRow } from './fork-agent-dashboard-rows'

export const FORK_DASHBOARD_INDENT_PX = 16

function MutedDash(): React.JSX.Element {
  return <span className="text-muted-foreground/50">-</span>
}

export function ForkAgentDashboardProjectRow({
  row,
  now,
  onOpenChat,
  onOpenProject
}: {
  row: ForkDashboardProjectRow
  now: number
  onOpenChat: (thread: AgentPaneThread) => void
  onOpenProject: (row: ForkDashboardProjectRow) => void
}): React.JSX.Element {
  return (
    <tr className="border-t border-border align-top">
      <td className="py-2 pr-4">
        <div
          className="flex min-w-0 items-center gap-2"
          style={{ paddingInlineStart: row.depth * FORK_DASHBOARD_INDENT_PX }}
        >
          <ForkProjectMark repo={row.repo} headerKey={row.revealRowKey} />
          <div className="flex min-w-0 flex-col">
            <button
              type="button"
              onClick={() => onOpenProject(row)}
              className="min-w-0 truncate text-left font-medium text-foreground outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring"
            >
              {row.label}
            </button>
            {row.relativePath ? (
              <span className="min-w-0 truncate font-mono text-2xs text-muted-foreground">
                {row.relativePath}
              </span>
            ) : null}
          </div>
        </div>
      </td>
      {FORK_DASHBOARD_SECTIONS.map((id) => (
        <td key={id} className="py-2 pr-4 text-right tabular-nums">
          {row.counts[id] > 0 ? (
            <span className={cn('font-medium', forkSectionTextClass(id))}>{row.counts[id]}</span>
          ) : (
            <MutedDash />
          )}
        </td>
      ))}
      <td className="py-1.5 pr-4">
        {row.chats.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {row.chats.map((chat) => (
              <ForkAgentChip
                key={chat.thread.paneKey}
                thread={chat.thread}
                section={chat.section}
                now={now}
                onOpen={onOpenChat}
              />
            ))}
          </div>
        ) : (
          <MutedDash />
        )}
      </td>
      <td className="py-2 text-right whitespace-nowrap tabular-nums text-muted-foreground">
        {row.lastActivityAt !== null ? formatShortTimeAgo(row.lastActivityAt, now) : <MutedDash />}
      </td>
    </tr>
  )
}
