import type React from 'react'
import { ForkProjectBrowser } from './ForkProjectBrowser'

const CLASSIC_KEY = 'orca.fork.classicProjectList'

/** The All projects tab: the fork browser, or upstream's list when `localStorage[CLASSIC_KEY] === '1'`. */
export function ForkProjectsBody({ classic }: { classic: React.ReactNode }): React.ReactNode {
  return localStorage.getItem(CLASSIC_KEY) === '1' ? classic : <ForkProjectBrowser />
}
