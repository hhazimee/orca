import { createContext } from 'react'

export type ForkAgentsListContextValue = {
  showProject: boolean
  /** Cards sit under a project or group heading. */
  nested: boolean
  archivedAt: Readonly<Record<string, number>>
}

/** Set only around the sidebar Agents list; rows render the fork card inside it. */
export const ForkAgentsListContext = createContext<ForkAgentsListContextValue | null>(null)
