import React from 'react'
import { Toggle } from '@/components/ui/toggle'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { forkAgentSectionLabel } from '@/components/activity/sidebar/fork/fork-agent-sections'
import { forkSectionDotClass } from '@/components/activity/sidebar/fork/fork-agent-section-tone'
import { FORK_DASHBOARD_SECTIONS, type ForkDashboardSection } from './fork-agent-dashboard-rows'

/** Section totals; pressing one filters the table to projects with a chat in it. */
export function ForkAgentDashboardStatCards({
  totals,
  section,
  onSectionChange
}: {
  totals: Record<ForkDashboardSection, number>
  section: ForkDashboardSection | null
  onSectionChange: (section: ForkDashboardSection | null) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="grid grid-cols-3 gap-3">
      {FORK_DASHBOARD_SECTIONS.map((id) => (
        <Toggle
          key={id}
          variant="chip"
          size="lg"
          pressed={section === id}
          onPressedChange={(pressed) => onSectionChange(pressed ? id : null)}
          className="h-auto min-w-0 justify-start text-left"
        >
          <span className="flex min-w-0 flex-col items-start gap-1 px-1.5 py-2.5">
            <span className="flex min-w-0 items-center gap-2 text-xs font-medium">
              <span className={cn('size-2 shrink-0 rounded-full', forkSectionDotClass(id))} />
              <span className="truncate">{forkAgentSectionLabel(id, t)}</span>
            </span>
            <span className="text-2xl font-semibold tabular-nums text-foreground">
              {totals[id]}
            </span>
          </span>
        </Toggle>
      ))}
    </div>
  )
}
