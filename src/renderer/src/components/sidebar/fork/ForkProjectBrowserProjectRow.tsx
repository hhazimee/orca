import React from 'react'
import { ChevronRight, Folder } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { RepoMark } from '@/components/repo/RepoMark'
import StatusIndicator from '@/components/sidebar/workspace-card/surface/StatusIndicator'
import { getWorktreeStatusLabel } from '@/lib/workspace/activity/worktree-status'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import { useTranslate } from '@/i18n/use-translate'
import type { ForkBrowserProject } from './fork-project-browser-model'
import { ForkProjectBrowserNewWorkspaceButton } from './ForkProjectBrowserNewWorkspaceButton'
import { ForkProjectBrowserWorkspaceList } from './ForkProjectBrowserWorkspaceList'

export const ForkProjectBrowserProjectRow = React.memo(function ForkProjectBrowserProjectRow({
  project,
  open,
  onToggle,
  now,
  locale
}: {
  project: ForkBrowserProject
  open: boolean
  onToggle: (key: string) => void
  now: number
  locale: string
}): React.JSX.Element {
  const t = useTranslate()
  const listId = `fork-project-browser-${encodeURIComponent(project.key)}`
  const count = t('auto.components.sidebar.fork.projectBrowser.workspaceCount', '{{value0}} ws', {
    value0: project.workspaces.length
  })
  const meta =
    project.lastActiveAt > 0
      ? `${count} · ${formatUiShortTimeAgo(project.lastActiveAt, locale, now)}`
      : count
  return (
    <div>
      <div className="group relative">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          data-fork-project-row=""
          className="flex h-8 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-[13px] text-foreground outline-none group-hover:bg-worktree-sidebar-accent group-has-[:focus-visible]:bg-worktree-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          onClick={() => onToggle(project.key)}
        >
          <ChevronRight
            aria-hidden="true"
            className={cn(
              'size-3.5 shrink-0 text-muted-foreground transition-transform duration-150',
              open && 'rotate-90',
              project.workspaces.length === 0 && 'invisible'
            )}
          />
          {project.repo ? (
            <RepoMark repo={project.repo} />
          ) : (
            <Folder aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          )}
          <span className="min-w-0 truncate font-medium">{project.name}</span>
          {project.liveStatus ? (
            <span className="flex shrink-0 items-center">
              <StatusIndicator status={project.liveStatus} aria-hidden="true" />
              <span className="sr-only">{getWorktreeStatusLabel(project.liveStatus)}</span>
            </span>
          ) : null}
          <span className="ml-auto shrink-0 pl-1 text-2xs tabular-nums text-muted-foreground group-has-[[data-fork-new-workspace]]:group-hover:invisible group-has-[[data-fork-new-workspace]]:group-has-[:focus-visible]:invisible">
            {meta}
          </span>
        </button>
        <ForkProjectBrowserNewWorkspaceButton project={project} />
      </div>
      {open && project.workspaces.length > 0 ? (
        <ForkProjectBrowserWorkspaceList id={listId} project={project} now={now} locale={locale} />
      ) : null}
    </div>
  )
})
