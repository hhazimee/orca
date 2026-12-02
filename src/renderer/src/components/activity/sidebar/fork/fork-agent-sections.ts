import type { Translate } from '@/i18n/use-translate'
import { activityThreadStatusId } from '@/components/activity/threads/activity-thread-presentation'
import type {
  ActivityThreadGroup,
  AgentPaneThread
} from '@/components/activity/threads/activity-thread-types'

import { isForkChatArchived } from './fork-chat-archived'

export const FORK_SECTION_KEYS = {
  needs: 'fork-section:needs',
  running: 'fork-section:running',
  done: 'fork-section:done',
  archived: 'fork-section:archived'
} as const

export type ForkAgentSectionId = keyof typeof FORK_SECTION_KEYS

export const FORK_ARCHIVED_SECTION_KEY = FORK_SECTION_KEYS.archived

const SECTION_ORDER: readonly ForkAgentSectionId[] = ['needs', 'running', 'done', 'archived']

export function forkAgentSectionId(
  thread: AgentPaneThread,
  archivedAt: Readonly<Record<string, number>>
): ForkAgentSectionId {
  if (isForkChatArchived(thread, archivedAt)) {
    return 'archived'
  }
  switch (activityThreadStatusId(thread)) {
    case 'waiting':
    case 'blocked':
    case 'permission':
    case 'failed':
      return 'needs'
    case 'working':
    case 'monitoring':
    case 'unverifiable':
      return 'running'
    case 'done':
    case 'idle':
    case 'interrupted':
    case 'unconfirmed':
      return 'done'
  }
}

export function forkAgentSectionLabel(id: ForkAgentSectionId, t: Translate): string {
  return sectionHeader(id, t).label
}

function sectionHeader(
  id: ForkAgentSectionId,
  t: Translate
): Pick<ActivityThreadGroup, 'label' | 'state'> {
  switch (id) {
    case 'needs':
      return {
        label: t('auto.components.activity.sidebar.fork.section.needs', 'Needs you'),
        state: 'waiting'
      }
    case 'running':
      return {
        label: t('auto.components.activity.sidebar.fork.section.running', 'Running'),
        state: 'working'
      }
    case 'done':
      return {
        label: t('auto.components.activity.sidebar.fork.section.done', 'Done'),
        state: 'done'
      }
    case 'archived':
      return { label: t('auto.components.activity.sidebar.fork.section.archived', 'Archived') }
  }
}

/** State sections in a fixed order; empty ones are left out and each keeps the input order. */
export function buildForkAgentSections(
  threads: readonly AgentPaneThread[],
  archivedAt: Readonly<Record<string, number>>,
  t: Translate
): ActivityThreadGroup[] {
  const buckets: Record<ForkAgentSectionId, AgentPaneThread[]> = {
    needs: [],
    running: [],
    done: [],
    archived: []
  }
  for (const thread of threads) {
    buckets[forkAgentSectionId(thread, archivedAt)].push(thread)
  }
  return SECTION_ORDER.filter((id) => buckets[id].length > 0).map((id) => ({
    key: FORK_SECTION_KEYS[id],
    ...sectionHeader(id, t),
    threads: buckets[id]
  }))
}
