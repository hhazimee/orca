import { describe, expect, it } from 'vitest'
import {
  FORK_ARCHIVED_CHATS_CAP,
  forkAgentsViewStateSchema,
  normalizeForkAgentsViewState,
  withForkChatArchived,
  type ForkAgentsViewState
} from './fork-agents-view-state'

describe('fork agents view state', () => {
  it('round-trips every state that archive and restore produce', () => {
    let state: ForkAgentsViewState = { scope: 'all', groupBy: 'group' }
    const steps: [string, boolean][] = [
      ['chat:a', true],
      ['tab-1:leaf-1', true],
      ['chat:a', false],
      ['chat:b', true],
      ['chat:b', true],
      ['tab-1:leaf-1', false],
      ['chat:b', false]
    ]
    steps.forEach(([paneKey, archived], index) => {
      state = withForkChatArchived(state, paneKey, archived, 1_000 + index)
      expect(forkAgentsViewStateSchema.safeParse(state).success).toBe(true)
      expect(normalizeForkAgentsViewState(state)).toEqual(state)
    })
    expect(state).toEqual({ scope: 'all', groupBy: 'group' })
  })

  it('drops malformed entries and keeps the valid ones', () => {
    expect(
      normalizeForkAgentsViewState({
        scope: 'nowhere',
        groupBy: 'colour',
        archivedAt: { 'chat:a': 5, 'chat:b': 'x', 'chat:c': Number.NaN, '': 3 },
        extra: true
      })
    ).toEqual({ archivedAt: { 'chat:a': 5 } })
    expect(normalizeForkAgentsViewState(['chat:a'])).toEqual({})
  })

  it('keeps the newest archives at the cap', () => {
    let state: ForkAgentsViewState = {}
    for (let i = 0; i <= FORK_ARCHIVED_CHATS_CAP; i += 1) {
      state = withForkChatArchived(state, `chat:${i}`, true, i)
    }
    const keys = Object.keys(state.archivedAt ?? {})
    expect(keys).toHaveLength(FORK_ARCHIVED_CHATS_CAP)
    expect(keys).not.toContain('chat:0')
    expect(state.archivedAt?.[`chat:${FORK_ARCHIVED_CHATS_CAP}`]).toBe(FORK_ARCHIVED_CHATS_CAP)
  })
})
