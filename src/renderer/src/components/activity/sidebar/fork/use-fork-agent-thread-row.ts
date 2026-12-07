import React, { useContext } from 'react'
import type { ActivityThreadGroup } from '@/components/activity/threads/activity-thread-types'
import { ForkAgentsListContext } from './fork-agents-list-context'
import { ForkAgentCard } from './ForkAgentCard'
import { ForkAgentOwnerHeader } from './ForkAgentOwnerHeader'
import { FORK_OWNER_SECTION_PREFIX } from './fork-agent-owner-sections'

/** The fork card inside the sidebar Agents list; null elsewhere, so other lists keep upstream's row. */
export function useForkAgentThreadRow(): typeof ForkAgentCard | null {
  return useContext(ForkAgentsListContext) ? ForkAgentCard : null
}

/** The fork heading for a project or group section; null keeps upstream's collapsible header. */
export function useForkAgentSectionHeader(
  group: ActivityThreadGroup | null
): React.JSX.Element | null {
  const inForkList = useContext(ForkAgentsListContext) !== null
  return inForkList && group?.key.startsWith(FORK_OWNER_SECTION_PREFIX)
    ? React.createElement(ForkAgentOwnerHeader, { group })
    : null
}
