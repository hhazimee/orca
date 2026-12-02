import React from 'react'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/i18n/use-translate'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import type {
  ForkDashboardProjectRow,
  ForkDashboardRow,
  ForkDashboardSection
} from './fork-agent-dashboard-rows'
import { ForkAgentDashboardStatCards } from './ForkAgentDashboardStatCards'
import { ForkAgentDashboardTable } from './ForkAgentDashboardTable'

export type ForkDashboardEmpty = 'no-projects' | 'no-chats' | null

/** Stat cards, the project table and the quiet-projects link; props only. */
export function ForkAgentDashboardView({
  rows,
  totals,
  section,
  onSectionChange,
  openOnly,
  quietCount,
  onShowQuiet,
  onOpenChat,
  onOpenProject,
  now,
  empty
}: {
  rows: readonly ForkDashboardRow[]
  totals: Record<ForkDashboardSection, number>
  section: ForkDashboardSection | null
  onSectionChange: (section: ForkDashboardSection | null) => void
  openOnly: boolean
  quietCount: number
  onShowQuiet: () => void
  onOpenChat: (thread: AgentPaneThread) => void
  onOpenProject: (row: ForkDashboardProjectRow) => void
  now: number
  empty: ForkDashboardEmpty
}): React.JSX.Element {
  const t = useTranslate()
  if (empty === 'no-projects') {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        {t('auto.components.forkAgentDashboard.noProjects', 'No projects')}
      </p>
    )
  }
  const showQuiet = openOnly && section === null && quietCount > 0
  return (
    <div className="flex flex-col gap-6">
      <ForkAgentDashboardStatCards
        totals={totals}
        section={section}
        onSectionChange={onSectionChange}
      />
      {empty === 'no-chats' ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {t('auto.components.forkAgentDashboard.noChats', 'No open chats')}
        </p>
      ) : (
        <ForkAgentDashboardTable
          rows={rows}
          now={now}
          onOpenChat={onOpenChat}
          onOpenProject={onOpenProject}
        />
      )}
      {showQuiet ? (
        <Button variant="link" size="inline" className="self-start" onClick={onShowQuiet}>
          {t('auto.components.forkAgentDashboard.showQuiet', 'Show {{count}} quiet projects', {
            count: quietCount,
            defaultValue_one: 'Show {{count}} quiet project'
          })}
        </Button>
      ) : null}
    </div>
  )
}
