import { useSyncExternalStore } from 'react'
import {
  normalizeForkAgentsViewState,
  withForkChatArchived,
  type ForkAgentsGroupBy,
  type ForkAgentsScope,
  type ForkAgentsViewState
} from '../../../../../../shared/orca-profiles/fork-agents-view-state'

type Updater = (state: ForkAgentsViewState) => ForkAgentsViewState

const EMPTY_ARCHIVED: Readonly<Record<string, number>> = Object.freeze({})

let state: ForkAgentsViewState = {}
let hydrated = false
let started = false
let writesInFlight = 0
let queued: Updater[] = []
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) {
    listener()
  }
}

function uiApi(): Window['api']['ui'] | null {
  return typeof window === 'undefined' ? null : (window.api?.ui ?? null)
}

function sameState(a: ForkAgentsViewState, b: ForkAgentsViewState): boolean {
  if (a.scope !== b.scope || a.groupBy !== b.groupBy) {
    return false
  }
  const aKeys = Object.keys(a.archivedAt ?? {})
  const bArchived = b.archivedAt ?? {}
  return (
    aKeys.length === Object.keys(bArchived).length &&
    aKeys.every((key) => a.archivedAt?.[key] === bArchived[key])
  )
}

function write(next: ForkAgentsViewState): void {
  state = next
  emit()
  const api = uiApi()
  if (!api) {
    return
  }
  writesInFlight += 1
  // ui.set merges top-level keys shallowly, so always send the whole object.
  void Promise.resolve(api.set({ forkAgentsView: next }))
    .catch(() => {})
    .finally(() => {
      writesInFlight -= 1
    })
}

function hydrate(value: unknown): void {
  const loaded = normalizeForkAgentsViewState(value)
  const pending = queued
  queued = []
  hydrated = true
  if (pending.length === 0) {
    state = loaded
    emit()
    return
  }
  write(pending.reduce((current, update) => update(current), loaded))
}

function applySync(value: unknown): void {
  // An echo of an older write would undo a newer one still on its way.
  if (!hydrated || writesInFlight > 0) {
    return
  }
  const next = normalizeForkAgentsViewState(value)
  if (!sameState(next, state)) {
    state = next
    emit()
  }
}

function start(): void {
  if (started) {
    return
  }
  started = true
  const api = uiApi()
  if (!api) {
    hydrate(undefined)
    return
  }
  api.onStateChanged((ui) => applySync(ui.forkAgentsView))
  api.get().then(
    (ui) => hydrate(ui.forkAgentsView),
    () => hydrate(undefined)
  )
}

function update(updater: Updater): void {
  if (!hydrated) {
    // Writing before the saved state loads would overwrite it.
    queued.push(updater)
    start()
    return
  }
  const next = updater(state)
  if (next !== state) {
    write(next)
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  start()
  return () => {
    listeners.delete(listener)
  }
}

const readScope = (): ForkAgentsScope => state.scope ?? 'project'
const readGroupBy = (): ForkAgentsGroupBy => state.groupBy ?? 'project'
const readArchivedAt = (): Readonly<Record<string, number>> => state.archivedAt ?? EMPTY_ARCHIVED
const readHydrated = (): boolean => hydrated

export function useForkAgentsScopePref(): ForkAgentsScope {
  return useSyncExternalStore(subscribe, readScope)
}

export function useForkAgentsGroupBy(): ForkAgentsGroupBy {
  return useSyncExternalStore(subscribe, readGroupBy)
}

export function useForkArchivedAt(): Readonly<Record<string, number>> {
  return useSyncExternalStore(subscribe, readArchivedAt)
}

export function useForkAgentsViewHydrated(): boolean {
  return useSyncExternalStore(subscribe, readHydrated)
}

export function isForkAgentsViewHydrated(): boolean {
  return hydrated
}

export function setForkAgentsScope(scope: ForkAgentsScope): void {
  update((current) => (current.scope === scope ? current : { ...current, scope }))
}

export function setForkAgentsGroupBy(groupBy: ForkAgentsGroupBy): void {
  update((current) => (current.groupBy === groupBy ? current : { ...current, groupBy }))
}

export function setForkChatArchived(
  thread: { paneKey: string; latestTimestamp: number },
  archived: boolean
): void {
  // Never earlier than the chat's own time, so a remote clock running ahead cannot undo it.
  const at = Math.max(Date.now(), thread.latestTimestamp)
  update((current) => withForkChatArchived(current, thread.paneKey, archived, at))
}
