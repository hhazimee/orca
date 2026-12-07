import type React from 'react'
import { Server, ServerOff } from 'lucide-react'
import { CommandItem } from '@/components/ui/command'
import { PaletteWorktreeStatusDot } from '@/components/cmd-j/palette-live-status'
import { RepoMark } from '@/components/repo/RepoMark'
import { getPaletteHostBadge } from '@/components/cmd-j/palette-host-badge'
import {
  resolveWorktreeBranchLabel,
  resolveWorktreeDisplayName
} from '@/lib/workspace/display/worktree-default-display-name'
import { useTranslate } from '@/i18n/use-translate'
import {
  getRepoExecutionHostId,
  isRuntimeOwnedSshTargetId
} from '../../../../../../shared/execution-host/execution-host'
import {
  isPaletteCurrentWorktree,
  getPaletteWorktreeExecutionHostId,
  resolvePaletteRepoForWorktree
} from '@/lib/workspace/search/palette-repo-resolution'
import { formatPaletteSessionAge } from '@/components/cmd-j/palette-session-age'
import type { WorktreePaletteItem } from '../../worktree-jump-palette-model'
import type { WorktreeJumpPaletteController } from '../../use-worktree-jump-palette-controller'
import { getWorkspaceLastActiveAt } from '../../../../../../shared/workspace-cleanup/workspace-last-active'
import { getWorktreeVisitTimestamp } from '@/lib/workspace/activation/worktree-visit-recency'
import {
  getPaletteSupportingTextLabel,
  HighlightedText,
  PaletteHostBadgeChip
} from '../worktree-jump-palette-row-content'

// Project leads the row; branch shows once; badges only when they tell rows apart.
export function ForkWorktreeJumpPaletteWorktreeRow({
  entry,
  renderKey,
  controller
}: {
  entry: WorktreePaletteItem
  renderKey: string
  controller: WorktreeJumpPaletteController
}): React.JSX.Element {
  const t = useTranslate()
  const { repoMap, activeWorktreeId, sshConnectionStates, hostOptions, handleSelectItem } =
    controller
  const worktree = entry.worktree
  const repo = resolvePaletteRepoForWorktree(worktree, repoMap, controller.repoByHostIdentity)
  const repoName = repo?.displayName ?? ''
  const branch = resolveWorktreeBranchLabel(worktree).trim()
  const worktreeLabel = resolveWorktreeDisplayName(worktree)
  const showLabel = worktreeLabel !== branch && worktreeLabel !== repoName
  const isCurrentWorktree = isPaletteCurrentWorktree(
    worktree,
    activeWorktreeId,
    controller.activeWorkspaceExecutionHostId
  )
  const sessionAge = formatPaletteSessionAge(
    controller.hasQuery
      ? entry.match.lastActiveAt
      : getWorkspaceLastActiveAt(
          worktree.lastActivityAt,
          getWorktreeVisitTimestamp(controller.lastVisitedAtByWorktreeId, worktree)
        ),
    controller.paletteNowMs,
    t
  )
  const sshConnectionId =
    repo?.connectionId && !isRuntimeOwnedSshTargetId(repo.connectionId) ? repo.connectionId : null
  const sshStatus = sshConnectionId
    ? (sshConnectionStates.get(sshConnectionId)?.status ?? 'disconnected')
    : null
  const isSshDisconnected = sshStatus != null && sshStatus !== 'connected'
  // The filter chip already names the host, so rows only label it when hosts are mixed.
  const hostBadge = getPaletteHostBadge(
    getPaletteWorktreeExecutionHostId(worktree) ?? (repo && getRepoExecutionHostId(repo)),
    hostOptions
  )

  return (
    <CommandItem
      value={renderKey}
      onSelect={() => handleSelectItem(entry)}
      data-current={isCurrentWorktree ? 'true' : undefined}
      shape="palette-row"
    >
      <div className="flex h-5 w-4 shrink-0 items-center justify-center self-start">
        <PaletteWorktreeStatusDot worktree={worktree} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {sshConnectionId && (
              <span
                aria-label={
                  isSshDisconnected
                    ? t('auto.components.WorktreeJumpPalette.63c2be1914', 'SSH disconnected')
                    : t('auto.components.WorktreeJumpPalette.34c8fbb46e', 'SSH remote')
                }
                className="inline-flex shrink-0 items-center"
              >
                {isSshDisconnected ? (
                  <ServerOff className="size-3.5 text-destructive" aria-hidden="true" />
                ) : (
                  <Server className="size-3.5 text-muted-foreground" aria-hidden="true" />
                )}
              </span>
            )}
            {repo ? <RepoMark repo={repo} /> : null}
            <span className="max-w-[45%] shrink-0 truncate text-[14px] font-semibold text-foreground">
              {repoName ? (
                <HighlightedText text={repoName} matchRanges={entry.match.repoRanges} />
              ) : (
                <HighlightedText text={worktreeLabel} matchRanges={entry.match.displayNameRanges} />
              )}
            </span>
            {repoName && showLabel ? (
              <span className="min-w-0 shrink truncate text-[13px] font-medium text-foreground/85">
                <HighlightedText text={worktreeLabel} matchRanges={entry.match.displayNameRanges} />
              </span>
            ) : null}
            {branch ? (
              <span className="min-w-0 truncate text-[12px] text-muted-foreground">
                <HighlightedText text={branch} matchRanges={entry.match.branchRanges} />
              </span>
            ) : null}
            {isCurrentWorktree && (
              <span className="shrink-0 self-center rounded-[6px] border border-border/60 bg-background/45 px-1.5 py-px text-[9px] font-medium leading-normal text-muted-foreground/88">
                {t('auto.components.WorktreeJumpPalette.556e7232ca', 'Current')}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <PaletteHostBadgeChip badge={hostBadge} />
            {sessionAge ? (
              <span
                aria-label={t(
                  'auto.components.WorktreeJumpPalette.lastActiveTime',
                  'Last active {{value0}} ago',
                  { value0: sessionAge }
                )}
                className="min-w-[3ch] text-right text-[11px] font-medium tabular-nums text-muted-foreground/70"
              >
                {sessionAge}
              </span>
            ) : null}
          </div>
        </div>
        {entry.match.supportingText && (
          <div className="mt-1.5 flex min-w-0 items-center gap-2 text-[12px] leading-5 text-muted-foreground/88">
            <span className="inline-flex h-[18px] shrink-0 items-center rounded border border-border bg-foreground/[0.04] px-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {getPaletteSupportingTextLabel(entry.match.supportingText.labelKind, t)}
            </span>
            <span className="truncate">
              <HighlightedText
                text={entry.match.supportingText.text}
                matchRanges={entry.match.supportingText.matchRanges}
              />
            </span>
          </div>
        )}
      </div>
    </CommandItem>
  )
}
