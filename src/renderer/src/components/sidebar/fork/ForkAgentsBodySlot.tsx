import React from 'react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/class-names'
import { selectActivityInboxEnabled } from '@/lib/activity-center-enabled'
import { SIDEBAR_PROJECTS_MIN_LIST_HEIGHT } from '../../../../../shared/sidebar-bots-height'
import { PROJECTS_SECTION_GROUP_KEY } from '../../../../../shared/sidebar-list/sections/group-keys'
import { selectSidebarBotsShown } from '../worktree-list/navigation/sidebar-keyboard-cycle-state'

/** While Active shows, the agents list takes the Projects list's place under Bots; otherwise it adds no box. */
export function ForkAgentsBodySlot({ children }: { children: React.ReactNode }): React.JSX.Element {
  const active = useAppStore((s) => s.sidebarBody === 'agents' && !selectActivityInboxEnabled(s))
  const botsShown = useAppStore(selectSidebarBotsShown)
  const collapsed = useAppStore(
    (s) => botsShown && s.collapsedGroups.has(PROJECTS_SECTION_GROUP_KEY)
  )
  return (
    <div
      {...(active ? { 'data-sidebar-projects-list': '' } : {})}
      className={cn(
        active ? 'flex min-h-0 flex-1 flex-col' : 'contents',
        active && collapsed && 'hidden'
      )}
      style={active && botsShown ? { minHeight: SIDEBAR_PROJECTS_MIN_LIST_HEIGHT } : undefined}
    >
      {children}
    </div>
  )
}
