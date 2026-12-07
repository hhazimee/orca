import React from 'react'
import { useAppStore } from '@/store/index'
import { formatUiShortTimeAgo } from '@/i18n/short-time-ago'
import {
  PaletteLiveStatusProvider,
  PaletteWorktreeStatusDot
} from '@/components/cmd-j/palette-live-status'
import { activateWorktreeFromSidebar } from '@/lib/workspace/activation/sidebar-worktree-activation'
import { resolveWorktreeDisplayName } from '@/lib/workspace/display/worktree-default-display-name'
import { isPaletteCurrentWorktree } from '@/lib/workspace/search/palette-repo-resolution'
import { getRepoExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import type { ForkBrowserProject } from './fork-project-browser-model'

export function ForkProjectBrowserWorkspaceList({
  id,
  project,
  now,
  locale
}: {
  id: string
  project: ForkBrowserProject
  now: number
  locale: string
}): React.JSX.Element {
  const activeWorktreeId = useAppStore((s) => s.activeWorktreeId)
  const activeHostId = useAppStore((s) => s.activeWorkspaceExecutionHostId)
  const { repo } = project
  return (
    <PaletteLiveStatusProvider active>
      <div id={id} role="group" aria-label={project.name} className="flex flex-col pb-1">
        {project.workspaces.map(({ worktree, lastActiveAt }) => {
          const current = isPaletteCurrentWorktree(worktree, activeWorktreeId, activeHostId)
          return (
            <button
              key={`${worktree.hostId ?? ''}\n${worktree.id}`}
              type="button"
              data-current={current ? 'true' : undefined}
              aria-current={current ? 'true' : undefined}
              className="flex h-7 w-full min-w-0 items-center gap-2 rounded-md pr-2 pl-8 text-left text-[13px] text-foreground outline-none hover:bg-worktree-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-[current=true]:bg-worktree-sidebar-accent"
              onClick={() =>
                void activateWorktreeFromSidebar(
                  worktree.id,
                  worktree.hostId ?? (repo ? getRepoExecutionHostId(repo) : undefined)
                )
              }
            >
              <span className="flex size-3 shrink-0 items-center justify-center">
                <PaletteWorktreeStatusDot worktree={worktree} />
              </span>
              <span className="min-w-0 flex-1 truncate">
                {resolveWorktreeDisplayName(worktree)}
              </span>
              {lastActiveAt > 0 ? (
                <span className="shrink-0 text-2xs tabular-nums text-muted-foreground">
                  {formatUiShortTimeAgo(lastActiveAt, locale, now)}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </PaletteLiveStatusProvider>
  )
}
