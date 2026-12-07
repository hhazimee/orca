import type React from 'react'
import { useAppStore } from '@/store'
import { appStoreActions } from '@/store/actions'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useTranslate } from '@/i18n/use-translate'

/** Active (live and today's agents by project) or All projects (the browser). */
export function ForkSidebarBodyTabs(): React.JSX.Element {
  const t = useTranslate()
  const body = useAppStore((s) => s.sidebarBody ?? 'workspaces')
  const { setSidebarBody } = appStoreActions
  return (
    <div className="shrink-0 px-2 py-1.5">
      <ToggleGroup
        type="single"
        value={body}
        onValueChange={(value) => {
          if (value === 'agents' || value === 'workspaces') {
            setSidebarBody(value)
          }
        }}
        spacing={1}
        size="sm"
        variant="segmented-card"
      >
        {/* Pointer intent before Radix roving focus can consume the click, as SidebarGroupByToggle does. */}
        <ToggleGroupItem value="agents" onPointerDownCapture={() => setSidebarBody('agents')}>
          {t('auto.components.sidebar.fork.bodyTabs.active', 'Active')}
        </ToggleGroupItem>
        <ToggleGroupItem
          value="workspaces"
          onPointerDownCapture={() => setSidebarBody('workspaces')}
        >
          {t('auto.components.sidebar.fork.bodyTabs.all', 'All projects')}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
