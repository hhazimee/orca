import React, { useCallback, useContext, useMemo, useState } from 'react'
import {
  ActivityThreadCollapseContext,
  type ActivityThreadCollapseState
} from '@/components/activity/thread-list/activity-thread-collapse-context'
import { cn } from '@/lib/class-names'
import { FORK_ARCHIVED_SECTION_KEY } from './fork-agent-sections'
import { ForkAgentsListContext, type ForkAgentsListContextValue } from './fork-agents-list-context'
import {
  setForkAgentsScope,
  useForkAgentsGroupBy,
  useForkArchivedAt
} from './fork-agents-view-store'
import { ForkAgentsScopeSwitch } from './ForkAgentsScopeSwitch'
import { useForkAgentsScope } from './use-fork-agents-scope'
import { useForkActiveProjectName } from './fork-agents-project-key'

function toggledKey(keys: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(keys)
  if (next.has(key)) {
    next.delete(key)
  } else {
    next.add(key)
  }
  return next
}

/** Scope switch, fork rows and Archived-collapsed-by-default around the sidebar Agents list. */
export function ForkAgentsListScope({
  active,
  children
}: {
  active: boolean
  children: React.ReactNode
}): React.JSX.Element {
  const { effectiveScope, activeProjectKey } = useForkAgentsScope()
  const archivedAt = useForkArchivedAt()
  const groupBy = useForkAgentsGroupBy()
  const activeProjectName = useForkActiveProjectName()
  const outer = useContext(ActivityThreadCollapseContext)
  const [localKeys, setLocalKeys] = useState<ReadonlySet<string>>(() => new Set())
  const toggleLocal = useCallback(
    (key: string) => setLocalKeys((prev) => toggledKey(prev, key)),
    []
  )

  // The caller's set stores Archived while it is OPEN, so it starts collapsed.
  const baseKeys = outer?.collapsedGroupKeys ?? localKeys
  const collapse = useMemo<ActivityThreadCollapseState>(
    () => ({
      collapsedGroupKeys: toggledKey(baseKeys, FORK_ARCHIVED_SECTION_KEY),
      onToggleGroupCollapse: outer?.onToggleGroupCollapse ?? toggleLocal
    }),
    [baseKeys, outer?.onToggleGroupCollapse, toggleLocal]
  )
  const listContext = useMemo<ForkAgentsListContextValue | null>(
    // A project section already names the project, so its cards drop it.
    () =>
      active
        ? { showProject: effectiveScope === 'all' && groupBy !== 'project', archivedAt }
        : null,
    [active, effectiveScope, groupBy, archivedAt]
  )

  // `contents` while inactive keeps the list mounted without taking layout space.
  return (
    <div className={cn(active ? 'flex min-h-0 flex-1 flex-col' : 'contents')}>
      {active ? (
        <ForkAgentsScopeSwitch
          scope={effectiveScope}
          projectAvailable={activeProjectKey !== null}
          projectName={activeProjectName}
          onScopeChange={setForkAgentsScope}
        />
      ) : null}
      <ActivityThreadCollapseContext.Provider value={collapse}>
        <ForkAgentsListContext.Provider value={listContext}>
          {children}
        </ForkAgentsListContext.Provider>
      </ActivityThreadCollapseContext.Provider>
    </div>
  )
}
