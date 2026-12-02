import React from 'react'
import { FolderTree } from 'lucide-react'
import { RepoIconGlyph } from '@/components/repo/repo-icon'
import { RepoMark } from '@/components/repo/RepoMark'
import { resolveProjectGroupHeaderColor } from '@/components/sidebar/worktree-list/rows/project-header-color'
import type { Repo } from '../../../../shared/repository/repo-types'

/** The project icon exactly as the sidebar's project header draws it. */
export function ForkProjectMark({
  repo,
  headerKey
}: {
  repo: Repo | null
  headerKey: string
}): React.JSX.Element {
  const color = repo
    ? resolveProjectGroupHeaderColor({ groupBy: 'repo', headerKey, badgeColor: repo.badgeColor })
    : undefined
  return (
    <span className="flex size-4 shrink-0 items-center justify-center rounded-[4px] text-muted-foreground">
      {repo && color ? (
        <RepoMark repo={repo} size="md" />
      ) : repo ? (
        <RepoIconGlyph repoIcon={repo.repoIcon} className="size-4" iconClassName="size-3.5" />
      ) : (
        <FolderTree className="size-3" />
      )}
    </span>
  )
}
