import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useTranslate } from '@/i18n/use-translate'
import type { ForkAgentsScope } from '../../../../../../shared/orca-profiles/fork-agents-view-state'

export function ForkAgentsScopeSwitch({
  scope,
  projectAvailable,
  onScopeChange
}: {
  scope: ForkAgentsScope
  projectAvailable: boolean
  onScopeChange: (scope: ForkAgentsScope) => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="shrink-0 border-b border-border px-2 py-1.5">
      <ToggleGroup
        type="single"
        value={scope}
        onValueChange={(value) => {
          if (value === 'project' || value === 'all') {
            onScopeChange(value)
          }
        }}
        spacing={1}
        size="sm"
        variant="segmented-card"
      >
        <ToggleGroupItem
          value="project"
          disabled={!projectAvailable}
          // Capture pointer intent before Radix roving focus can consume the click, as SidebarGroupByToggle does.
          onPointerDownCapture={() => {
            if (projectAvailable) {
              onScopeChange('project')
            }
          }}
        >
          {t('auto.components.activity.sidebar.fork.scope.project', 'This project')}
        </ToggleGroupItem>
        <ToggleGroupItem value="all" onPointerDownCapture={() => onScopeChange('all')}>
          {t('auto.components.activity.sidebar.fork.scope.all', 'All projects')}
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
