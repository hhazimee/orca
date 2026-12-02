import type { UiViewHistory } from './ui-slice-contract-core'
import type { UISliceGet, UISliceSet } from './ui-slice-contract'
import { rewindHistoryIndexPastView } from './workspace-navigation-history'

export type ForkAgentDashboardSlice = {
  previousViewBeforeAgentDashboard: Exclude<UiViewHistory, 'agent-dashboard'>
  openAgentDashboardPage: () => void
  closeAgentDashboardPage: () => void
}

/** Same open/close and history rules as the Artifacts page. */
export function createForkAgentDashboardActions(
  set: UISliceSet,
  get: UISliceGet
): ForkAgentDashboardSlice {
  return {
    previousViewBeforeAgentDashboard: 'terminal',
    openAgentDashboardPage: () => {
      get().recordViewVisit('agent-dashboard')
      set((state) => ({
        activeView: 'agent-dashboard',
        previousViewBeforeAgentDashboard:
          state.activeView === 'agent-dashboard'
            ? state.previousViewBeforeAgentDashboard
            : state.activeView
      }))
    },
    closeAgentDashboardPage: () =>
      set((state) => ({
        activeView: state.previousViewBeforeAgentDashboard,
        worktreeNavHistoryIndex: rewindHistoryIndexPastView(state, 'agent-dashboard')
      }))
  }
}
