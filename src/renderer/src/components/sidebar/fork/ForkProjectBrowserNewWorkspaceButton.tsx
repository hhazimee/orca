import React from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { useRepoSshGate } from '@/lib/workspace/catalog/use-repo-ssh-gate'
import { openHeaderCreateComposer } from '@/components/sidebar/worktree-list/rows/header-create-workspace-target'
import { getRepoHeaderCreateState } from '@/components/sidebar/worktree-list/rows/repo-header-create-state'
import type { Repo } from '../../../../../shared/repository/repo-types'
import type { ProjectGroup } from '../../../../../shared/project/groups/project-group-types'
import type { ForkBrowserProject } from './fork-project-browser-model'

function NewWorkspaceButtonView({
  name,
  onClick
}: {
  name: string
  onClick: () => void
}): React.JSX.Element {
  const t = useTranslate()
  // Shown on row hover or keyboard focus, over the row's meta text.
  return (
    <span
      data-fork-new-workspace=""
      className="absolute top-1/2 right-1.5 flex -translate-y-1/2 rounded-md bg-worktree-sidebar-accent opacity-0 group-hover:opacity-100 group-has-[:focus-visible]:opacity-100"
    >
      <Button
        type="button"
        variant="ghost-on-accent-inset"
        size="xs-compact"
        aria-label={t(
          'auto.components.sidebar.fork.projectBrowser.newWorkspaceIn',
          'New workspace in {{value0}}',
          { value0: name }
        )}
        onClick={onClick}
      >
        <Plus />
        {t('auto.components.sidebar.fork.projectBrowser.newWorkspace', 'New workspace')}
      </Button>
    </span>
  )
}

function RepoNewWorkspaceButton({ repo, name }: { repo: Repo; name: string }) {
  const t = useTranslate()
  const sshGate = useRepoSshGate(repo)
  if (getRepoHeaderCreateState({ repo, label: name, sshGate }, t).disabled) {
    return null
  }
  // Each browser row is one host's copy, so the composer targets that host.
  return (
    <NewWorkspaceButtonView
      name={name}
      onClick={() => openHeaderCreateComposer(repo, { pinHost: true })}
    />
  )
}

function FolderNewWorkspaceButton({ group, name }: { group: ProjectGroup; name: string }) {
  if (!group.parentPath) {
    return null
  }
  return (
    <NewWorkspaceButtonView
      name={name}
      onClick={() =>
        useAppStore.getState().openModal('new-workspace-composer', {
          initialProjectGroupId: group.id,
          telemetrySource: 'sidebar'
        })
      }
    />
  )
}

/** The sidebar's own create flow for this project; absent where the sidebar would refuse. */
export function ForkProjectBrowserNewWorkspaceButton({
  project
}: {
  project: ForkBrowserProject
}): React.JSX.Element | null {
  if (project.repo) {
    return <RepoNewWorkspaceButton repo={project.repo} name={project.name} />
  }
  if (project.folderGroup) {
    return <FolderNewWorkspaceButton group={project.folderGroup} name={project.name} />
  }
  return null
}
