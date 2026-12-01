import React from 'react'
import type { VirtualItem } from '@tanstack/react-virtual'
import { useFocusedAgentPaneKey } from '@/components/sidebar/workspace-card/activity/focused-agent-row-highlight'
import type {
  ForkProjectChatRow,
  ForkSidebarRow
} from '../../../../../../shared/sidebar-list/fork-sidebar-row-types'
import { getVirtualRowTransform } from '../viewport/virtual-rows'
import { SIDEBAR_TREE_INDENT, getProjectGroupHeaderPaddingLeft } from '../rows/indentation'
import { ForkProjectChatRowView } from './ForkProjectChatRow'
import { ForkWorktreeFoldRowView } from './ForkWorktreeFoldRow'
import { openForkProjectChat, useForkChatThread } from './fork-project-chat-index'

function getForkRowIndent(depth: number): number {
  return getProjectGroupHeaderPaddingLeft(depth) + SIDEBAR_TREE_INDENT
}

function ForkChatVirtualRow({ row }: { row: ForkProjectChatRow }): React.JSX.Element {
  const thread = useForkChatThread(row.paneKey)
  const focusedPaneKey = useFocusedAgentPaneKey(thread?.worktree.id ?? '')
  if (!thread) {
    return <div className="h-6" />
  }
  return (
    <ForkProjectChatRowView
      thread={thread}
      current={focusedPaneKey === row.paneKey}
      indent={getForkRowIndent(row.depth)}
      onOpen={openForkProjectChat}
    />
  )
}

export function renderForkSidebarRow(args: {
  row: ForkSidebarRow
  vItem: VirtualItem
  measureVirtualRowElement: (element: HTMLDivElement | null) => void
  toggleGroup: (key: string) => void
}): React.JSX.Element {
  const { row, vItem } = args
  return (
    <div
      key={vItem.key}
      role="presentation"
      data-worktree-virtual-row
      data-worktree-virtual-row-key={String(vItem.key)}
      data-worktree-virtual-row-start={vItem.start}
      data-index={vItem.index}
      ref={args.measureVirtualRowElement}
      className="absolute left-0 right-0 top-0 px-1 pb-1.5"
      style={{ transform: getVirtualRowTransform(vItem.start) }}
    >
      {row.type === 'fork-chat' ? (
        <ForkChatVirtualRow row={row} />
      ) : (
        <ForkWorktreeFoldRowView
          count={row.count}
          open={row.open}
          indent={getForkRowIndent(row.depth)}
          onToggle={() => args.toggleGroup(row.openKey)}
        />
      )}
    </div>
  )
}
