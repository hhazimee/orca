import React from 'react'
import { FolderTree } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { forkAgentSectionLabel } from '@/components/activity/sidebar/fork/fork-agent-sections'
import {
  FORK_DASHBOARD_SECTIONS,
  type ForkDashboardProjectRow,
  type ForkDashboardRow
} from './fork-agent-dashboard-rows'
import {
  FORK_DASHBOARD_INDENT_PX,
  ForkAgentDashboardProjectRow
} from './ForkAgentDashboardProjectRow'

const COLUMN_COUNT = 6

export function ForkAgentDashboardTable({
  rows,
  now,
  onOpenChat,
  onOpenProject
}: {
  rows: readonly ForkDashboardRow[]
  now: number
  onOpenChat: (thread: AgentPaneThread) => void
  onOpenProject: (row: ForkDashboardProjectRow) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <table className="w-full table-fixed border-collapse text-[13px]">
      <colgroup>
        <col className="w-[26%]" />
        <col className="w-22" />
        <col className="w-20" />
        <col className="w-16" />
        <col />
        <col className="w-24" />
      </colgroup>
      <thead>
        <tr className="text-left text-xs font-medium text-muted-foreground">
          <th className="pb-2 pr-4 font-medium">
            {t('auto.components.forkAgentDashboard.project', 'Project')}
          </th>
          {FORK_DASHBOARD_SECTIONS.map((id) => (
            <th key={id} className="pb-2 pr-4 text-right font-medium whitespace-nowrap">
              {forkAgentSectionLabel(id, t)}
            </th>
          ))}
          <th className="pb-2 pr-4 font-medium">
            {t('auto.components.forkAgentDashboard.agents', 'Agents')}
          </th>
          <th className="pb-2 text-right font-medium whitespace-nowrap">
            {t('auto.components.forkAgentDashboard.lastActivity', 'Last activity')}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) =>
          row.kind === 'group' ? (
            <tr key={`group:${row.key}`} className="border-t border-border">
              <td colSpan={COLUMN_COUNT} className="pt-3 pb-1.5">
                <div
                  className="flex min-w-0 items-center gap-2 text-xs font-semibold text-muted-foreground"
                  style={{ paddingInlineStart: row.depth * FORK_DASHBOARD_INDENT_PX }}
                >
                  <FolderTree className="size-3.5 shrink-0" />
                  <span className="truncate">{row.group.name}</span>
                </div>
              </td>
            </tr>
          ) : (
            <ForkAgentDashboardProjectRow
              key={row.key}
              row={row}
              now={now}
              onOpenChat={onOpenChat}
              onOpenProject={onOpenProject}
            />
          )
        )}
      </tbody>
    </table>
  )
}
