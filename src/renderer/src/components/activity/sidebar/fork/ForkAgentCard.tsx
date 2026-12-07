import React, { useContext } from 'react'
import { Archive, ArchiveRestore, ExternalLink, X } from 'lucide-react'
import { AgentTypeIcon } from '@/components/agent/icons/agent-type-icon'
import { TooltipProvider } from '@/components/ui/tooltip'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'
import { useUiLanguageRevision } from '@/i18n/use-ui-language-revision'
import { getActivityThreadWorkspaceTitle } from '@/lib/workspace/activity/activity-thread-display'
import {
  EventTime,
  ThreadAgentStateIndicator
} from '@/components/activity/thread-list/activity-thread-controls'
import {
  ActivityThreadRowAction,
  type ActivityThreadRow
} from '@/components/activity/thread-list/activity-thread-row'
import { ActivityThreadHoverCard } from '@/components/activity/thread-preview/activity-thread-hover-card'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { branchDisplayName } from '@/components/sidebar/workspace-card/identity/worktree-branch-display'
import { formatAgentTypeLabel } from '../../../../../../shared/agent-status/presentation/agent-type-label'
import { isFolderRepo } from '../../../../../../shared/repository/repo-kind'
import { forkAgentStatusLine } from './fork-agent-status-line'
import { ForkThreadProjectLine } from './ForkThreadProjectLine'
import { ForkAgentsListContext } from './fork-agents-list-context'
import { isForkChatArchived } from './fork-chat-archived'
import { setForkChatArchived } from './fork-agents-view-store'
import { useForkAgentCardPlacement } from './fork-agent-card-placement-store'

// Folder workspaces and standalone terminals carry a display name or nothing in `branch`.
function forkThreadBranch(thread: AgentPaneThread): string | null {
  const branch = thread.worktree.branch?.trim()
  return thread.repo && !isFolderRepo(thread.repo) && branch ? branchDisplayName(branch) : null
}

/** The sidebar Agents card: project and branch, title, then status, agent and actions. */
export const ForkAgentCard = React.memo(function ForkAgentCard({
  thread,
  selected,
  multiSelected = false,
  onSelect,
  onJump,
  onClear,
  onMarkRead,
  canJump,
  compactMode,
  showJumpAction = true,
  previewSuppressed = false
}: React.ComponentProps<typeof ActivityThreadRow>): React.JSX.Element {
  const t = useTranslate()
  useUiLanguageRevision()
  const context = useContext(ForkAgentsListContext)
  const archived = context ? isForkChatArchived(thread, context.archivedAt) : false
  const title = thread.paneTitle.trim() || getActivityThreadWorkspaceTitle(thread.worktree)
  const status = forkAgentStatusLine(thread, t)
  const branch = forkThreadBranch(thread)
  const agentLabel = formatAgentTypeLabel(thread.agentType)
  const placement = useForkAgentCardPlacement(thread.paneKey)
  const nested = Boolean(context?.nested) && !archived
  // Under a heading, only a workspace's first card names its branch.
  const leads = !nested || placement?.branchLead !== false
  const showProject = (context?.showProject ?? false) && leads
  const hasLeadLine = leads && (showProject || branch !== null)
  const time = (
    <EventTime
      timestamp={thread.latestTimestamp}
      compact
      className="shrink-0 whitespace-nowrap py-0.5 text-xs font-medium text-foreground/60 hover:text-foreground/60"
    />
  )

  const card = (
    <ActivityThreadHoverCard
      thread={thread}
      onJumpToWorkspace={onJump}
      canJumpToWorkspace={canJump}
      suppressed={previewSuppressed}
    >
      <div
        data-current={selected ? 'true' : undefined}
        data-worktree-card-surface="true"
        data-worktree-card-active={selected ? 'primary' : undefined}
        data-worktree-card-selected={multiSelected || undefined}
        onClick={(event) => onSelect(thread, event)}
        role="listitem"
        aria-label={title}
        aria-current={selected ? 'true' : undefined}
        className="group relative flex w-full cursor-pointer gap-1.5 rounded-lg border border-transparent px-1.5 py-1.5 text-left transition-[background-color,border-color,opacity,box-shadow] duration-200 outline-none select-none worktree-sidebar-card-hover focus-visible:ring-1 focus-visible:ring-ring"
      >
        <span className="mt-0.5 inline-flex shrink-0">
          <ThreadAgentStateIndicator thread={thread} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          {hasLeadLine ? (
            <div className="flex min-w-0 items-center gap-1.5">
              <ForkThreadProjectLine thread={thread} showProject={showProject} branch={branch} />
              {time}
            </div>
          ) : null}
          <div className="flex min-w-0 items-start gap-1.5">
            <button
              type="button"
              aria-label={title}
              aria-keyshortcuts="Enter Space"
              onClick={(event) => {
                event.stopPropagation()
                onSelect(thread, event)
              }}
              className={cn(
                'block min-w-0 flex-1 cursor-pointer text-left text-[13px] leading-5 text-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring',
                compactMode ? 'truncate' : 'line-clamp-2 break-words',
                thread.unread ? 'font-semibold' : 'font-medium'
              )}
            >
              {title}
            </button>
            {thread.unread ? (
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-unread" />
            ) : null}
            {hasLeadLine ? null : time}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 text-xs leading-4 text-muted-foreground">
            <span
              className={cn(
                'min-w-0 truncate',
                status.needsYou ? 'text-agent-question-text' : 'text-foreground/70'
              )}
            >
              {status.text}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex min-w-0 shrink-0 items-center gap-1">
              <AgentTypeIcon agentType={thread.agentType} size={12} />
              <span className="truncate text-2xs">{agentLabel}</span>
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1">
              <TooltipProvider delayDuration={800} skipDelayDuration={0}>
                {canJump && showJumpAction ? (
                  <ActivityThreadRowAction
                    label={t(
                      'auto.components.activity.ActivityPrototypePage.4616ea39fd',
                      'Jump to workspace'
                    )}
                    onClick={() => onJump(thread)}
                  >
                    <ExternalLink className="size-2.75" />
                  </ActivityThreadRowAction>
                ) : null}
                <ActivityThreadRowAction
                  label={
                    archived
                      ? t('auto.components.activity.sidebar.fork.restore', 'Restore')
                      : t('auto.components.activity.sidebar.fork.archive', 'Archive')
                  }
                  onClick={() => {
                    if (!archived && thread.unread) {
                      onMarkRead(thread)
                    }
                    setForkChatArchived(thread, !archived)
                  }}
                >
                  {archived ? (
                    <ArchiveRestore className="size-2.75" />
                  ) : (
                    <Archive className="size-2.75" />
                  )}
                </ActivityThreadRowAction>
                {onClear ? (
                  <ActivityThreadRowAction
                    label={t(
                      'auto.components.activity.ActivityThreadRow.clearNotification',
                      'Clear notification'
                    )}
                    keyboardReachable
                    onClick={() => onClear(thread)}
                  >
                    <X className="size-2.75" />
                  </ActivityThreadRowAction>
                ) : null}
              </TooltipProvider>
            </span>
          </div>
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 bottom-0 h-px origin-left scale-x-0 rounded-full bg-muted-foreground/50 group-data-[hover-card-resting]:scale-x-100 group-data-[hover-card-resting]:transition-transform group-data-[hover-card-resting]:duration-400 group-data-[hover-card-resting]:ease-linear motion-reduce:hidden"
        />
      </div>
    </ActivityThreadHoverCard>
  )
  if (!nested) {
    return card
  }
  // Guide line under the heading's mark; the negative margin bridges the row gap so it reads as one line.
  return (
    <div
      className={cn(
        '-mb-0.5 ml-[13px] border-l pb-0.5 pl-1.5',
        placement?.tone === 'needs' ? 'border-agent-question/60' : 'border-border'
      )}
    >
      {card}
    </div>
  )
})
