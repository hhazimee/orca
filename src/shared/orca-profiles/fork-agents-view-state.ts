import * as z from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'

export const FORK_AGENTS_SCOPES = ['project', 'all'] as const

export type ForkAgentsScope = (typeof FORK_AGENTS_SCOPES)[number]

export const FORK_AGENTS_GROUP_BYS = ['status', 'project', 'group'] as const

export type ForkAgentsGroupBy = (typeof FORK_AGENTS_GROUP_BYS)[number]

/** Fork-only Agents sidebar state: the scope switch, sectioning and archived chats by pane key. */
export type ForkAgentsViewState = {
  scope?: ForkAgentsScope
  groupBy?: ForkAgentsGroupBy
  archivedAt?: Record<string, number>
}

export const FORK_ARCHIVED_CHATS_CAP = 1000

export const forkAgentsViewStateSchema = lazyZodSchema(() =>
  z
    .object({
      scope: z.enum(FORK_AGENTS_SCOPES).optional(),
      groupBy: z.enum(FORK_AGENTS_GROUP_BYS).optional(),
      archivedAt: z.record(z.string(), z.number().finite()).optional()
    })
    .strict()
)

function isForkAgentsScope(value: unknown): value is ForkAgentsScope {
  return value === 'project' || value === 'all'
}

function isForkAgentsGroupBy(value: unknown): value is ForkAgentsGroupBy {
  return value === 'status' || value === 'project' || value === 'group'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function capArchivedAt(archivedAt: Record<string, number>): Record<string, number> {
  const entries = Object.entries(archivedAt)
  if (entries.length <= FORK_ARCHIVED_CHATS_CAP) {
    return archivedAt
  }
  entries.sort((a, b) => b[1] - a[1])
  return Object.fromEntries(entries.slice(0, FORK_ARCHIVED_CHATS_CAP))
}

/** Drops malformed entries one by one so a bad value never costs the valid archives. */
export function normalizeForkAgentsViewState(value: unknown): ForkAgentsViewState {
  if (!isRecord(value)) {
    return {}
  }
  const state: ForkAgentsViewState = {}
  if (isForkAgentsScope(value.scope)) {
    state.scope = value.scope
  }
  if (isForkAgentsGroupBy(value.groupBy)) {
    state.groupBy = value.groupBy
  }
  const rawArchived = value.archivedAt
  if (isRecord(rawArchived)) {
    const archivedAt: Record<string, number> = {}
    for (const [paneKey, at] of Object.entries(rawArchived)) {
      if (paneKey !== '' && typeof at === 'number' && Number.isFinite(at)) {
        archivedAt[paneKey] = at
      }
    }
    if (Object.keys(archivedAt).length > 0) {
      state.archivedAt = capArchivedAt(archivedAt)
    }
  }
  return state
}

export function withForkChatArchived(
  state: ForkAgentsViewState,
  paneKey: string,
  archived: boolean,
  now: number
): ForkAgentsViewState {
  const { [paneKey]: _previous, ...rest } = state.archivedAt ?? {}
  void _previous
  const archivedAt = archived ? capArchivedAt({ ...rest, [paneKey]: now }) : rest
  const { archivedAt: _old, ...withoutArchive } = state
  void _old
  return Object.keys(archivedAt).length > 0 ? { ...withoutArchive, archivedAt } : withoutArchive
}
