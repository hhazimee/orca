import type { UISlicePreferences } from '@/store/slices/ui/ui-slice-contract-preferences'

/** The bell opens Active at the top, where agents that need you are sorted. */
export function openForkActiveAgents(
  setSidebarBody: ((body: UISlicePreferences['sidebarBody']) => void) | undefined
): void {
  setSidebarBody?.('agents')
  requestAnimationFrame(() => {
    const list = document.querySelector('[data-activity-virtual-list]')
    list?.parentElement?.scrollTo({ top: 0, behavior: 'smooth' })
  })
}
