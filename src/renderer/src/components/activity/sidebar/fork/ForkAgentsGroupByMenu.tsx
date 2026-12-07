import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '@/components/ui/dropdown-menu'
import { useTranslate, type Translate } from '@/i18n/use-translate'
import {
  FORK_AGENTS_GROUP_BYS,
  type ForkAgentsGroupBy
} from '../../../../../../shared/orca-profiles/fork-agents-view-state'
import { setForkAgentsGroupBy, useForkAgentsGroupBy } from './fork-agents-view-store'

function groupByLabel(groupBy: ForkAgentsGroupBy, t: Translate): string {
  switch (groupBy) {
    case 'status':
      return t('auto.components.activity.ActivityPrototypePage.4a3986b200', 'Status')
    case 'project':
      return t('auto.components.activity.ActivityPrototypePage.8c3b621ddf', 'Project')
    case 'group':
      return t('auto.components.activity.sidebar.fork.groupBy.group', 'Group')
  }
}

function isForkGroupBy(value: string): value is ForkAgentsGroupBy {
  return value === 'status' || value === 'project' || value === 'group'
}

/** Group by submenu for the sidebar Agents list: status sections, one per project, or one per project group. */
export function ForkAgentsGroupByMenu(): React.JSX.Element {
  const t = useTranslate()
  const groupBy = useForkAgentsGroupBy()
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <span className="flex flex-1 items-center justify-between gap-3">
          <span>{t('auto.components.activity.ActivityPrototypePage.770d458144', 'Group by')}</span>
          <span className="min-w-0 truncate text-[11px] font-medium text-muted-foreground">
            {groupByLabel(groupBy, t)}
          </span>
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-40">
        <DropdownMenuRadioGroup
          value={groupBy}
          onValueChange={(value) => {
            if (isForkGroupBy(value)) {
              setForkAgentsGroupBy(value)
            }
          }}
        >
          {FORK_AGENTS_GROUP_BYS.map((value) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              onSelect={(event) => event.preventDefault()}
            >
              {groupByLabel(value, t)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
