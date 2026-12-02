import { useContext } from 'react'
import { ForkAgentsListContext } from './fork-agents-list-context'
import { ForkAgentCard } from './ForkAgentCard'

/** The fork card inside the sidebar Agents list; null elsewhere, so other lists keep upstream's row. */
export function useForkAgentThreadRow(): typeof ForkAgentCard | null {
  return useContext(ForkAgentsListContext) ? ForkAgentCard : null
}
