import React, { useContext } from 'react'
import { SectionCollapseAllButton } from '@/components/sidebar/worktree-list/controls/SectionCollapseAllButton'
import { ActivityThreadCollapseContext } from '@/components/activity/thread-list/activity-thread-collapse-context'
import { useTranslate } from '@/i18n/use-translate'
import type { ActivityThreadGroup } from '@/components/activity/threads/activity-thread-types'
import { FORK_ARCHIVED_SECTION_KEY } from './fork-agent-sections'

/** Folds or opens every section of the sidebar Agents list; Archived keeps its own state. */
export function ForkAgentsFoldAllButton({
  groups
}: {
  groups: readonly ActivityThreadGroup[]
}): React.JSX.Element | null {
  const t = useTranslate()
  const collapse = useContext(ActivityThreadCollapseContext)
  const keys = groups.map((group) => group.key).filter((key) => key !== FORK_ARCHIVED_SECTION_KEY)
  if (!collapse || keys.length === 0) {
    return null
  }
  const allCollapsed = keys.every((key) => collapse.collapsedGroupKeys.has(key))
  const onToggle = (): void => {
    for (const key of keys) {
      if (collapse.collapsedGroupKeys.has(key) === allCollapsed) {
        collapse.onToggleGroupCollapse(key)
      }
    }
  }
  return (
    <SectionCollapseAllButton
      allCollapsed={allCollapsed}
      onToggle={onToggle}
      collapseLabel={t('auto.components.activity.sidebar.fork.collapseAll', 'Collapse all')}
      expandLabel={t('auto.components.activity.sidebar.fork.expandAll', 'Expand all')}
      alwaysShown
    />
  )
}
