import { useSyncExternalStore } from 'react'
import type { ForkAgentCardPlacement } from './fork-agent-owner-sections'

const TONES: readonly ForkAgentCardPlacement['tone'][] = ['needs', 'running', 'done']

let placements: ReadonlyMap<string, ForkAgentCardPlacement> = new Map()
const listeners = new Set<() => void>()

/** The list publishes after it regroups; cards read their own entry. */
export function publishForkAgentCardPlacements(
  next: ReadonlyMap<string, ForkAgentCardPlacement>
): void {
  if (next === placements) {
    return
  }
  placements = next
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Primitive snapshot so unchanged cards skip re-rendering. */
export function useForkAgentCardPlacement(paneKey: string): ForkAgentCardPlacement | null {
  const encoded = useSyncExternalStore(subscribe, () => {
    const placement = placements.get(paneKey)
    return placement ? `${placement.branchLead ? 1 : 0}${placement.tone}` : ''
  })
  const tone = TONES.find((entry) => entry === encoded.slice(1))
  return tone ? { branchLead: encoded[0] === '1', tone } : null
}
