import { useAgentPaneThreadsDefaultHostId } from '@/components/activity/threads/use-agent-pane-thread-store-data'
import type { ForkAgentsScope } from '../../../../../../shared/orca-profiles/fork-agents-view-state'
import { useForkActiveProjectKey } from './fork-agents-project-key'
import { useForkAgentsScopePref } from './fork-agents-view-store'

export type ForkAgentsScopeState = {
  scope: ForkAgentsScope
  /** 'all' while no project is active; the saved choice is kept. */
  effectiveScope: ForkAgentsScope
  activeProjectKey: string | null
}

export function useForkAgentsScope(): ForkAgentsScopeState {
  const scope = useForkAgentsScopePref()
  const activeProjectKey = useForkActiveProjectKey(useAgentPaneThreadsDefaultHostId())
  return {
    scope,
    effectiveScope: scope === 'project' && activeProjectKey !== null ? 'project' : 'all',
    activeProjectKey
  }
}
