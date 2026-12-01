import type { HostSectionRow } from '../../../../../../shared/sidebar-list/hosts/host-section-rows'
import type { WorktreeOccurrencePlan } from '../../../../../../shared/sidebar-list/lineage/worktree-occurrence-plan'
import type { Repo } from '../../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../../shared/worktree/types'
import {
  getWorktreeExecutionHostId,
  type ExecutionHostId
} from '../../../../../../shared/execution-host/execution-host'
import { composeWorktreeHostIdentity } from '../../../../../../shared/worktree/host-qualified-identity'
import { getFolderLaneSectionKey } from '../../../../../../shared/sidebar-list/folders/folder-workspace-occurrences'
import { getFolderWorkspaceHostIdentity } from '../../../../../../shared/folder-workspaces/folder-workspace-worktree'
import {
  PINNED_GROUP_KEY,
  isProjectGroupHeaderKey,
  isProjectSectionGroupKey
} from '../../../../../../shared/sidebar-list/sections/group-keys'
import {
  getForkWorktreeFoldOpenKey,
  type ForkSidebarRow
} from '../../../../../../shared/sidebar-list/fork-sidebar-row-types'
import type { ForkChatIndex } from './fork-project-chat-index'

type HeaderRow = Extract<HostSectionRow, { type: 'header' }>
type ItemRow = Extract<HostSectionRow, { type: 'item' }>
type OwnerKind = 'project' | 'pinned' | 'group'

export type ForkProjectRowsArgs = {
  sectionRows: HostSectionRow[]
  occurrencePlan: Pick<WorktreeOccurrencePlan<Worktree>, 'bySection'>
  collapsedGroups: ReadonlySet<string>
  repoMap: ReadonlyMap<string, Repo>
  defaultHostId: ExecutionHostId
  chatIndex: ForkChatIndex
  isFoldOpen: (openKey: string) => boolean
}

function getOwnerKind(header: HeaderRow): OwnerKind | null {
  if (header.key === PINNED_GROUP_KEY) {
    return 'pinned'
  }
  if (isProjectGroupHeaderKey(header.key)) {
    return header.projectGroup?.id ? 'group' : null
  }
  return isProjectSectionGroupKey(header.key) ? 'project' : null
}

function isExpanded(header: HeaderRow, collapsedGroups: ReadonlySet<string>): boolean {
  return !collapsedGroups.has(header.collapseKey ?? header.key)
}

/** The rows a header owns: everything up to the next header or host header. */
function getSpanEnd(rows: readonly HostSectionRow[], headerIndex: number): number {
  let end = headerIndex + 1
  while (end < rows.length && rows[end].type !== 'header' && rows[end].type !== 'host-header') {
    end += 1
  }
  return end
}

function getOwnerIdentities(
  header: HeaderRow,
  kind: OwnerKind,
  span: readonly HostSectionRow[],
  args: ForkProjectRowsArgs
): Set<string> {
  const sectionKey =
    kind === 'group' && header.projectGroup?.id
      ? getFolderLaneSectionKey(header.projectGroup.id)
      : header.key
  const identities = new Set<string>()
  for (const occurrence of args.occurrencePlan.bySection.get(sectionKey) ?? []) {
    const worktree = occurrence.row
    const hostId = getWorktreeExecutionHostId(
      worktree,
      args.repoMap.get(worktree.repoId),
      args.defaultHostId
    )
    if (header.hostId === undefined || header.hostId === hostId) {
      identities.add(composeWorktreeHostIdentity(hostId, worktree.id))
    }
  }
  for (const row of span) {
    if (row.type === 'folder-workspace') {
      identities.add(getFolderWorkspaceHostIdentity(row.folderWorkspace))
    }
  }
  return identities
}

function getChatPaneKeys(identities: ReadonlySet<string>, chatIndex: ForkChatIndex): string[] {
  const paneKeys: string[] = []
  for (const identity of identities) {
    const keys = chatIndex.byIdentity.get(identity)
    if (keys) {
      paneKeys.push(...keys)
    }
  }
  const rank = chatIndex.rankByPaneKey
  return paneKeys.sort((a, b) => (rank.get(a) ?? 0) - (rank.get(b) ?? 0))
}

/** Puts each expanded project's open chats under its header and folds its worktree cards. */
export function buildForkProjectSectionRows(args: ForkProjectRowsArgs): HostSectionRow[] {
  const rows = args.sectionRows
  const result: HostSectionRow[] = []
  let changed = false
  let index = 0
  while (index < rows.length) {
    const row = rows[index]
    result.push(row)
    index += 1
    if (row.type !== 'header') {
      continue
    }
    const kind = getOwnerKind(row)
    if (!kind || !isExpanded(row, args.collapsedGroups)) {
      continue
    }
    const end = getSpanEnd(rows, index - 1)
    const span = rows.slice(index, end)
    index = end
    const depth = row.projectGroupDepth ?? 0
    const keyBase = `${row.hostId ?? ''}:${row.key}`
    const extra: ForkSidebarRow[] = getChatPaneKeys(
      getOwnerIdentities(row, kind, span, args),
      args.chatIndex
    ).map((paneKey) => ({
      type: 'fork-chat',
      key: `fork-chat:${keyBase}:${paneKey}`,
      paneKey,
      depth
    }))
    let body = span
    const itemCount = span.filter((entry) => entry.type === 'item').length
    if (kind === 'project' && (row.count > 0 || itemCount > 0)) {
      const openKey = getForkWorktreeFoldOpenKey(row)
      const open = args.isFoldOpen(openKey)
      extra.push({
        type: 'fork-worktree-fold',
        key: `fork-fold:${keyBase}`,
        openKey,
        count: row.count || itemCount,
        open,
        depth
      })
      if (!open) {
        body = span.filter((entry) => entry.type !== 'item')
      }
    }
    if (extra.length > 0) {
      changed = true
    }
    result.push(...extra, ...body)
  }
  return changed ? result : rows
}

/** Open keys of the folds whose span holds an item matching `matches`. */
export function findFoldKeysForWorktree(
  sectionRows: readonly HostSectionRow[],
  collapsedGroups: ReadonlySet<string>,
  matches: (row: ItemRow) => boolean
): string[] {
  const keys: string[] = []
  let owner: HeaderRow | null = null
  for (const row of sectionRows) {
    if (row.type === 'header') {
      owner = getOwnerKind(row) === 'project' && isExpanded(row, collapsedGroups) ? row : null
      continue
    }
    if (row.type === 'host-header') {
      owner = null
      continue
    }
    if (owner && row.type === 'item' && matches(row)) {
      const key = getForkWorktreeFoldOpenKey(owner)
      if (!keys.includes(key)) {
        keys.push(key)
      }
    }
  }
  return keys
}
