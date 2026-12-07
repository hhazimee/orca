import { useAgentPaneThreadsDefaultHostId } from '@/components/activity/threads/use-agent-pane-thread-store-data'
import type {
  ForkAgentsGroupBy,
  ForkAgentsScope
} from '../../../../../../shared/orca-profiles/fork-agents-view-state'
import { useForkActiveProjectKey } from './fork-agents-project-key'
import { useForkAgentsGroupBy, useForkAgentsScopePref } from './fork-agents-view-store'

export type ForkAgentsScopeState = {
  scope: ForkAgentsScope
  /** 'all' while no project is active; the saved choice is kept. */
  effectiveScope: ForkAgentsScope
  activeProjectKey: string | null
  /** One project grouped by project is a single section, so it falls back to status. */
  effectiveGroupBy: ForkAgentsGroupBy
}

export function useForkAgentsScope(): ForkAgentsScopeState {
  const scope = useForkAgentsScopePref()
  const groupBy = useForkAgentsGroupBy()
  const activeProjectKey = useForkActiveProjectKey(useAgentPaneThreadsDefaultHostId())
  const effectiveScope = scope === 'project' && activeProjectKey !== null ? 'project' : 'all'
  return {
    scope,
    effectiveScope,
    activeProjectKey,
    effectiveGroupBy: effectiveScope === 'project' && groupBy === 'project' ? 'status' : groupBy
  }
}
