import type { ForkAgentsViewState } from './fork-agents-view-state'

/** Moves an archive entry when its pane gets a new key. Returns the same object when nothing moves. */
export function rekeyForkArchivedChat(
  state: ForkAgentsViewState | undefined,
  fromPaneKey: string,
  toPaneKey: string
): ForkAgentsViewState | undefined {
  const at = state?.archivedAt?.[fromPaneKey]
  if (!state || at === undefined || fromPaneKey === toPaneKey) {
    return state
  }
  const { [fromPaneKey]: _moved, ...rest } = state.archivedAt ?? {}
  void _moved
  return { ...state, archivedAt: { ...rest, [toPaneKey]: at } }
}
