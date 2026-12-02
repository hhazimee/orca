import React from 'react'
import { LayoutDashboard } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME } from '@/components/sidebar/chrome/sidebar-nav-controls'

/** Sidebar nav entry for the Agent dashboard page; same look as Tasks and Automations. */
export function ForkAgentDashboardNavButton(): React.JSX.Element {
  const t = useTranslate()
  const active = useAppStore((s) => s.activeView === 'agent-dashboard')
  const openPage = useAppStore((s) => s.openAgentDashboardPage)
  return (
    <button
      type="button"
      onClick={openPage}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] font-medium tracking-tight transition-colors',
        active
          ? 'bg-worktree-sidebar-accent text-worktree-sidebar-accent-foreground'
          : 'text-worktree-sidebar-foreground/60 hover:bg-worktree-sidebar-foreground/8'
      )}
    >
      <LayoutDashboard
        className={cn('size-4 shrink-0', !active && SIDEBAR_NAV_DIMMED_ICON_CLASS_NAME)}
        strokeWidth={active ? 2.25 : 1.75}
      />
      <span className="flex-1">
        {t('auto.components.forkAgentDashboard.title', 'Agent dashboard')}
      </span>
    </button>
  )
}
