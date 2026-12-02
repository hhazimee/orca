import { useMemo } from 'react'
import { useTranslate } from '@/i18n/use-translate'
import type { useAgentPaneThreads } from '@/components/activity/threads/use-agent-pane-threads'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { buildForkAgentSections } from './fork-agent-sections'
import { forkThreadProjectKey } from './fork-agents-project-key'
import { useForkAgentsViewHydrated, useForkArchivedAt } from './fork-agents-view-store'
import { useForkAgentsScope } from './use-fork-agents-scope'
import { isForkChatArchived } from './fork-chat-archived'

type AgentPaneThreads = ReturnType<typeof useAgentPaneThreads>

const NO_GROUPS: AgentPaneThreads['visibleThreadGroups'] = []

/** Narrows upstream's filtered threads to the scope and regroups them into state sections. */
export function useForkAgentsListThreads(threads: AgentPaneThreads): AgentPaneThreads {
  const t = useTranslate()
  const { effectiveScope, activeProjectKey } = useForkAgentsScope()
  const archivedAt = useForkArchivedAt()
  // Rendering before the saved archive loads would flash archived chats.
  const hydrated = useForkAgentsViewHydrated()
  const upstreamThreads = threads.visibleThreads
  const defaultHostId = threads.storeData.defaultHostId

  const visibleThreads = useMemo(
    () =>
      effectiveScope === 'project' && activeProjectKey !== null
        ? upstreamThreads.filter(
            (thread) => forkThreadProjectKey(thread, defaultHostId) === activeProjectKey
          )
        : upstreamThreads,
    [effectiveScope, activeProjectKey, upstreamThreads, defaultHostId]
  )
  const visibleThreadGroups = useMemo(
    () => (hydrated ? buildForkAgentSections(visibleThreads, archivedAt, t) : NO_GROUPS),
    [hydrated, visibleThreads, archivedAt, t]
  )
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
