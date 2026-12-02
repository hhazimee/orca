import { useMemo, useState, useSyncExternalStore } from 'react'
import { useAppStore } from '@/store'
import {
  getActivityThreadInputs,
  readActivityThreadSnapshot,
  subscribeActivityThreads,
  type ActivityThreadInputs
} from '@/components/activity/threads/activity-thread-projection'
import { collectHiddenChildAgentPaneKeys } from '@/components/activity/threads/activity-thread-child-agent'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { createActivityThreadActions } from '@/components/activity/thread-list/activity-thread-actions'
import {
  getWorktreeExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { composeWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import {
  useForkAgentsViewHydrated,
  useForkArchivedAt
} from '@/components/activity/sidebar/fork/fork-agents-view-store'
import { isForkChatArchived } from '@/components/activity/sidebar/fork/fork-chat-archived'

/** Open chats keyed by the host-qualified worktree they run in, newest first. */
export type ForkChatIndex = {
  byIdentity: ReadonlyMap<string, readonly string[]>
  rankByPaneKey: ReadonlyMap<string, number>
}

const EMPTY_INDEX: ForkChatIndex = { byIdentity: new Map(), rankByPaneKey: new Map() }
const NO_THREADS: readonly AgentPaneThread[] = []
const noopUnsubscribe = (): void => {}
const subscribeNone = (): (() => void) => noopUnsubscribe
const readNoInputs = (): null => null
const subscribeAll = (listener: () => void): (() => void) =>
  subscribeActivityThreads('all', listener)
const readAllInputs = (): ActivityThreadInputs => getActivityThreadInputs('all')

function readAllThreads(): readonly AgentPaneThread[] {
  return readActivityThreadSnapshot('all', getActivityThreadInputs('all')).allThreads
}

/** Chats the sidebar shows: no hidden child agents, no archived chats, newest first. */
export function forkOpenChats(
  threads: readonly AgentPaneThread[],
  archivedAt: Readonly<Record<string, number>>
): AgentPaneThread[] {
  const hiddenChildren = collectHiddenChildAgentPaneKeys(threads)
  return threads
    .filter(
      (thread) => !hiddenChildren.has(thread.paneKey) && !isForkChatArchived(thread, archivedAt)
    )
    .sort((a, b) => b.latestTimestamp - a.latestTimestamp)
}

function buildForkChatIndex(
  threads: readonly AgentPaneThread[],
  defaultHostId: ExecutionHostId,
  archivedAt: Readonly<Record<string, number>>
): { fingerprint: string; index: ForkChatIndex } {
  if (threads.length === 0) {
    return { fingerprint: '', index: EMPTY_INDEX }
  }
  const sorted = forkOpenChats(threads, archivedAt)
  const byIdentity = new Map<string, string[]>()
  const rankByPaneKey = new Map<string, number>()
  const parts: string[] = []
  sorted.forEach((thread, rank) => {
    const identity = composeWorktreeHostIdentity(
      getWorktreeExecutionHostId(thread.worktree, thread.repo ?? undefined, defaultHostId),
      thread.worktree.id
    )
    const keys = byIdentity.get(identity)
    if (keys) {
      keys.push(thread.paneKey)
    } else {
      byIdentity.set(identity, [thread.paneKey])
    }
    rankByPaneKey.set(thread.paneKey, rank)
    parts.push(`${identity}\n${thread.paneKey}`)
  })
  return { fingerprint: parts.join('\n\n'), index: { byIdentity, rankByPaneKey } }
}

/** Every host's threads from the shared Activity projection, attached only while enabled. */
export function useForkAllThreads(enabled = true): readonly AgentPaneThread[] {
  const inputs = useSyncExternalStore(
    enabled ? subscribeAll : subscribeNone,
    enabled ? readAllInputs : readNoInputs
  )
  return inputs ? readActivityThreadSnapshot('all', inputs).allThreads : NO_THREADS
}

/** Attaches the Activity projection only while enabled; status ticks keep the same index object. */
export function useForkProjectChatIndex(
  enabled: boolean,
  defaultHostId: ExecutionHostId
): ForkChatIndex {
  const hydrated = useForkAgentsViewHydrated()
  const threads = useForkAllThreads(enabled && hydrated)
  const archivedAt = useForkArchivedAt()
  const built = useMemo(
    () => buildForkChatIndex(threads, defaultHostId, archivedAt),
    [threads, defaultHostId, archivedAt]
  )
  // Keep the previous index while the chat set is unchanged, adopting a new one during render.
  const [stable, setStable] = useState(built)
  if (stable.fingerprint === built.fingerprint) {
    return stable.index
  }
  setStable(built)
  return built.index
}

const threadsByPaneKeyCache = new WeakMap<
  readonly AgentPaneThread[],
  Map<string, AgentPaneThread>
>()

function findThread(paneKey: string): AgentPaneThread | undefined {
  const threads = readAllThreads()
  let byPaneKey = threadsByPaneKeyCache.get(threads)
  if (!byPaneKey) {
    byPaneKey = new Map(threads.map((thread) => [thread.paneKey, thread]))
    threadsByPaneKeyCache.set(threads, byPaneKey)
  }
  return byPaneKey.get(paneKey)
}

/** One chat's live thread, so status, unread and time update without rebuilding the list. */
export function useForkChatThread(paneKey: string): AgentPaneThread | undefined {
  return useSyncExternalStore(subscribeAll, () => findThread(paneKey))
}

/** Opens a chat the way the Agents list does. */
export function openForkProjectChat(thread: AgentPaneThread): void {
  const { acknowledgeAgents, unacknowledgeAgents } = useAppStore.getState()
  createActivityThreadActions({
    getMarkAllReadThreads: () => [],
    acknowledgeAgents,
    unacknowledgeAgents
  }).selectThread(thread)
}
