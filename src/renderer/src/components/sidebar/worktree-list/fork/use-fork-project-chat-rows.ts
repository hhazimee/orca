import { useEffect, useMemo } from 'react'
import { useAppStore } from '@/store'
import type { SidebarListModel, SidebarListModelArgs } from '../listing/sidebar-list-model'
import { renderRowContainsWorktree, rowKeyMatchesRenderRow } from '../navigation/render-row-lookup'
import { useForkProjectChatIndex } from './fork-project-chat-index'
import { buildForkProjectSectionRows, findFoldKeysForWorktree } from './fork-project-chat-rows'

type ListModelHook = (args: SidebarListModelArgs) => SidebarListModel

const NO_KEYS: readonly string[] = []

/** Wraps a sidebar list model hook so Group by Project shows project chats and folds worktrees. */
export function withForkProjectChatRows(hook: ListModelHook): ListModelHook {
  return function useForkProjectChatListModel(args) {
    return useForkProjectChatRows(hook(args), args)
  }
}

function useForkProjectChatRows(
  model: SidebarListModel,
  args: SidebarListModelArgs
): SidebarListModel {
  const enabled = args.groupBy === 'repo'
  const chatIndex = useForkProjectChatIndex(enabled, args.defaultHostId)
  const pendingRevealWorktree = useAppStore((s) => s.pendingRevealWorktree)
  const pendingRevealSidebarRow = useAppStore((s) => s.pendingRevealSidebarRow)
  const { sectionRows, occurrencePlan, effectiveCollapsedGroups } = model.rowModel
  const agentSendTargetWorktreeId = args.agentSendTargetWorktreeId

  // Reveals open their target's fold for good; the send picker only while it targets it.
  const revealFoldKeys = useMemo(() => {
    if (!enabled || (!pendingRevealWorktree && !pendingRevealSidebarRow)) {
      return NO_KEYS
    }
    return findFoldKeysForWorktree(sectionRows, effectiveCollapsedGroups, (item) => {
      if (pendingRevealSidebarRow && rowKeyMatchesRenderRow(item, pendingRevealSidebarRow.rowKey)) {
        return true
      }
      if (
        !pendingRevealWorktree ||
        (!pendingRevealWorktree.rowKey &&
          pendingRevealWorktree.worktreeId === agentSendTargetWorktreeId)
      ) {
        return false
      }
      return pendingRevealWorktree.rowKey
        ? item.rowKey === pendingRevealWorktree.rowKey
        : renderRowContainsWorktree(
            item,
            pendingRevealWorktree.worktreeId,
            pendingRevealWorktree.executionHostId
          )
    })
  }, [
    enabled,
    sectionRows,
    effectiveCollapsedGroups,
    pendingRevealWorktree,
    pendingRevealSidebarRow,
    agentSendTargetWorktreeId
  ])
  const sendTargetFoldKeys = useMemo(
    () =>
      enabled && agentSendTargetWorktreeId
        ? findFoldKeysForWorktree(
            sectionRows,
            effectiveCollapsedGroups,
            (item) => item.worktree.id === agentSendTargetWorktreeId
          )
        : NO_KEYS,
    [enabled, sectionRows, effectiveCollapsedGroups, agentSendTargetWorktreeId]
  )

  useEffect(() => {
    const { collapsedGroups, toggleCollapsedGroup } = useAppStore.getState()
    for (const key of revealFoldKeys) {
      if (!collapsedGroups.has(key)) {
        toggleCollapsedGroup(key)
      }
    }
  }, [revealFoldKeys])

  const forkSectionRows = useMemo(() => {
    if (!enabled) {
      return sectionRows
    }
    const forced = new Set([...revealFoldKeys, ...sendTargetFoldKeys])
    return buildForkProjectSectionRows({
      sectionRows,
      occurrencePlan,
      collapsedGroups: effectiveCollapsedGroups,
      repoMap: args.repoMap,
      defaultHostId: args.defaultHostId,
      chatIndex,
      isFoldOpen: (openKey) => args.collapsedGroups.has(openKey) || forced.has(openKey)
    })
  }, [
    enabled,
    sectionRows,
    occurrencePlan,
    effectiveCollapsedGroups,
    args.repoMap,
    args.defaultHostId,
    args.collapsedGroups,
    chatIndex,
    revealFoldKeys,
    sendTargetFoldKeys
  ])

  return useMemo(
    () =>
      forkSectionRows === sectionRows
        ? model
        : { ...model, rowModel: { ...model.rowModel, sectionRows: forkSectionRows } },
    [model, forkSectionRows, sectionRows]
  )
}
