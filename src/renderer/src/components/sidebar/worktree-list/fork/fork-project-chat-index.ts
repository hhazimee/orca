import { useMemo, useRef, useSyncExternalStore } from 'react'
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

function buildForkChatIndex(
  threads: readonly AgentPaneThread[],
  defaultHostId: ExecutionHostId
): { fingerprint: string; index: ForkChatIndex } {
  if (threads.length === 0) {
    return { fingerprint: '', index: EMPTY_INDEX }
  }
  const hiddenChildren = collectHiddenChildAgentPaneKeys(threads)
  const sorted = threads
    .filter((thread) => !hiddenChildren.has(thread.paneKey))
    .sort((a, b) => b.latestTimestamp - a.latestTimestamp)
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

/** Attaches the Activity projection only while enabled; status ticks keep the same index object. */
export function useForkProjectChatIndex(
  enabled: boolean,
  defaultHostId: ExecutionHostId
): ForkChatIndex {
  const inputs = useSyncExternalStore(
    enabled ? subscribeAll : subscribeNone,
    enabled ? readAllInputs : readNoInputs
  )
  const threads = inputs ? readActivityThreadSnapshot('all', inputs).allThreads : NO_THREADS
  const built = useMemo(() => buildForkChatIndex(threads, defaultHostId), [threads, defaultHostId])
  const stable = useRef(built)
  if (stable.current.fingerprint !== built.fingerprint) {
    stable.current = built
  }
  return stable.current.index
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
