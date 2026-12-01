/** Fork-only sidebar rows: a project's open chats and the fold over its worktree cards. */
export type ForkProjectChatRow = {
  type: 'fork-chat'
  key: string
  paneKey: string
  depth: number
}

export type ForkWorktreeFoldRow = {
  type: 'fork-worktree-fold'
  key: string
  openKey: string
  count: number
  open: boolean
  depth: number
}

export type ForkSidebarRow = ForkProjectChatRow | ForkWorktreeFoldRow

export type ForkSidebarRowType = ForkSidebarRow['type']

/** h-6 row plus the pb-1.5 gap upstream rows use. */
export const FORK_SIDEBAR_ROW_ESTIMATE = 24 + 6

export function isForkSidebarRow<T extends { type: string }>(
  row: T
): row is Extract<T, { type: ForkSidebarRowType }> {
  return row.type === 'fork-chat' || row.type === 'fork-worktree-fold'
}

/** Stored in collapsedGroups while the fold is OPEN, so every fold starts closed. Host-independent like project collapse. */
export function getForkWorktreeFoldOpenKey(header: { key: string; collapseKey?: string }): string {
  return `fork-worktrees-open:${header.collapseKey ?? header.key}`
}
