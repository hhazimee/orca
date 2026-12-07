import { useLayoutEffect, useMemo } from 'react'
import { useNow } from '@/lib/window-activity/use-now'
import { useTranslate } from '@/i18n/use-translate'
import type { useAgentPaneThreads } from '@/components/activity/threads/use-agent-pane-threads'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { buildForkAgentOwnerSections, forkAgentCardPlacements } from './fork-agent-owner-sections'
import { publishForkAgentCardPlacements } from './fork-agent-card-placement-store'
import { useForkAgentSectionOwner } from './fork-agent-section-owner'
import {
  useForkAgentsGroupBy,
  useForkAgentsViewHydrated,
  useForkArchivedAt
} from './fork-agents-view-store'
import { isForkChatArchived } from './fork-chat-archived'
import { buildForkAgentSections, forkAgentSectionId } from './fork-agent-sections'

type AgentPaneThreads = ReturnType<typeof useAgentPaneThreads>

const NO_GROUPS: AgentPaneThreads['visibleThreadGroups'] = []

const ACTIVE_WINDOW_MS = 24 * 60 * 60 * 1000

/** Keeps today's and live agents, then regroups them by status, project or group. */
export function useForkAgentsListThreads(threads: AgentPaneThreads): AgentPaneThreads {
  const t = useTranslate()
  const groupBy = useForkAgentsGroupBy()
  const archivedAt = useForkArchivedAt()
  // Rendering before the saved archive loads would flash archived chats.
  const hydrated = useForkAgentsViewHydrated()
  const now = useNow(5 * 60_000)
  const upstreamThreads = threads.visibleThreads
  // Live, archived, or touched in the last day; older chats stay reachable from All projects.
  const visibleThreads = useMemo(
    () =>
      upstreamThreads.filter(
        (thread) =>
          thread.latestTimestamp >= now - ACTIVE_WINDOW_MS ||
          forkAgentSectionId(thread, archivedAt) !== 'done'
      ),
    [upstreamThreads, now, archivedAt]
  )
  const ownerOf = useForkAgentSectionOwner(groupBy, threads.storeData.defaultHostId)
  const visibleThreadGroups = useMemo(() => {
    if (!hydrated) {
      return NO_GROUPS
    }
    return groupBy === 'status'
      ? buildForkAgentSections(visibleThreads, archivedAt, t)
      : buildForkAgentOwnerSections(visibleThreads, archivedAt, t, ownerOf)
  }, [hydrated, groupBy, visibleThreads, archivedAt, t, ownerOf])
  useLayoutEffect(() => {
    publishForkAgentCardPlacements(forkAgentCardPlacements(visibleThreadGroups))
  }, [visibleThreadGroups])
  return useMemo(
    () => ({ ...threads, visibleThreads, visibleThreadGroups }),
    [threads, visibleThreads, visibleThreadGroups]
  )
}

/** Archived chats stay out of the sidebar badge. */
export function useForkUnarchivedThreads(threads: AgentPaneThread[]): AgentPaneThread[] {
  const archivedAt = useForkArchivedAt()
  return useMemo(
    () =>
      Object.keys(archivedAt).length === 0
        ? threads
        : threads.filter((thread) => !isForkChatArchived(thread, archivedAt)),
    [threads, archivedAt]
  )
}
