import React from 'react'
import { useTranslate } from '@/i18n/use-translate'
import { useAppStore } from '@/store/index'
import { recordCollapsedGroupChanges } from '@/store/slices/ui/collapsed-group-toggle'
import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import { SectionCollapseAllButton } from '../controls/SectionCollapseAllButton'
import { nextCollapseLevelKeys, nextExpandLevelKeys } from './fork-project-collapse-levels'

/** Fork patch: always-shown collapse and expand, one level per click. */
export function ForkProjectsLevelButtons({
  rows,
  collapsed
}: {
  rows: readonly HostSectionRow[]
  /** What is displayed, which may differ from stored state while a picker forces sections open. */
  collapsed: ReadonlySet<string>
}): React.JSX.Element {
  const t = useTranslate()
  const apply = (keys: string[], fold: boolean): void => {
    if (keys.length === 0) {
      return
    }
    const { collapsedGroups, setCollapsedGroups } = useAppStore.getState()
    const next = new Set(collapsedGroups)
    for (const key of keys) {
      if (fold) {
        next.add(key)
      } else {
        next.delete(key)
      }
    }
    setCollapsedGroups(recordCollapsedGroupChanges(collapsedGroups, next, keys))
  }
  const collapseLabel = t(
    'auto.components.sidebar.ForkProjectsLevelButtons.collapse',
    'Collapse one level'
  )
  const expandLabel = t(
    'auto.components.sidebar.ForkProjectsLevelButtons.expand',
    'Expand one level'
  )
  return (
    <>
      <SectionCollapseAllButton
        allCollapsed={false}
        onToggle={() => apply(nextCollapseLevelKeys(rows, collapsed), true)}
        collapseLabel={collapseLabel}
        expandLabel={collapseLabel}
        alwaysShown
        toggleAttributes={{ 'data-projects-collapse-toggle': '' }}
      />
      <SectionCollapseAllButton
        allCollapsed
        onToggle={() => apply(nextExpandLevelKeys(rows, collapsed), false)}
        collapseLabel={expandLabel}
        expandLabel={expandLabel}
        alwaysShown
      />
    </>
  )
}
