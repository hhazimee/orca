import React, { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/store'
import { Switch } from '@/components/ui/switch'
import { useTranslate } from '@/i18n/use-translate'
import { useNow } from '@/lib/window-activity/use-now'
import { RailPage, RailPageBody, RailPageScroll } from '@/components/rail-page/RailPage'
import { RailPageHeader } from '@/components/rail-page/RailPageHeader'
import { openForkProjectChat } from '@/components/sidebar/worktree-list/fork/fork-project-chat-index'
import type { ForkDashboardSection } from './fork-agent-dashboard-rows'
import { filterForkDashboardRows, forkDashboardTotals } from './fork-agent-dashboard-filter'
import { openForkDashboardProject } from './fork-agent-dashboard-navigation'
import { useForkAgentDashboardRows } from './use-fork-agent-dashboard-rows'
import { ForkAgentDashboardView, type ForkDashboardEmpty } from './ForkAgentDashboardView'

function useCloseOnEscape(onClose: () => void): void {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return
      }
      const target = event.target
      if (target instanceof HTMLElement) {
        if (target.dataset.escapeClearsValue === 'true') {
          return
        }
        if (
          target instanceof HTMLInputElement ||
          target instanceof HTMLTextAreaElement ||
          target instanceof HTMLSelectElement ||
          target.isContentEditable
        ) {
          event.preventDefault()
          target.blur()
          return
        }
      }
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
}

export default function ForkAgentDashboardPage(): React.JSX.Element {
  const t = useTranslate()
  const closePage = useAppStore((s) => s.closeAgentDashboardPage)
  const [openOnly, setOpenOnly] = useState(true)
  const [section, setSection] = useState<ForkDashboardSection | null>(null)
  const { rows, hydrated } = useForkAgentDashboardRows()
  const now = useNow(30_000)
  useCloseOnEscape(closePage)

  const totals = useMemo(() => forkDashboardTotals(rows), [rows])
  const filtered = useMemo(
    () => filterForkDashboardRows(rows, { openOnly, section }),
    [rows, openOnly, section]
  )
  const empty: ForkDashboardEmpty = !rows.some((row) => row.kind === 'project')
    ? 'no-projects'
    : !filtered.rows.some((row) => row.kind === 'project')
      ? 'no-chats'
      : null
  const openOnlyLabel = t('auto.components.forkAgentDashboard.openOnly', 'Open chats only')

  return (
    <RailPage as="main" tabIndex={-1} className="outline-none">
      <RailPageHeader
        title={t('auto.components.forkAgentDashboard.title', 'Agent dashboard')}
        close={{
          label: t('auto.components.forkAgentDashboard.close', 'Close agent dashboard'),
          tooltip: t('auto.components.skills.SkillsPage.closeTooltip', 'Close · Esc'),
          onClose: closePage
        }}
        actions={
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            {openOnlyLabel}
            <Switch size="compact" checked={openOnly} onCheckedChange={setOpenOnly} />
          </label>
        }
      />
      <RailPageBody>
        <RailPageScroll className="min-h-0 flex-1 overflow-y-auto scrollbar-sleek">
          {/* Rendering before the saved archive loads would flash archived chats. */}
          {hydrated ? (
            <div className="px-(--rail-page-gutter) py-5">
              <ForkAgentDashboardView
                rows={filtered.rows}
                totals={totals}
                section={section}
                onSectionChange={setSection}
                openOnly={openOnly}
                quietCount={filtered.quietCount}
                onShowQuiet={() => setOpenOnly(false)}
                onOpenChat={openForkProjectChat}
                onOpenProject={openForkDashboardProject}
                now={now}
                empty={empty}
              />
            </div>
          ) : null}
        </RailPageScroll>
      </RailPageBody>
    </RailPage>
  )
}
