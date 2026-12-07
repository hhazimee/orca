import { useMemo, useState, useSyncExternalStore } from 'react'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import {
  selectFolderWorkspaces,
  selectWorktreesByRepo
} from '@/store/workspaces/catalog/workspace-record-fields'
import { resolveQualifiedIndexedFolderWorkspace } from '@/store/folder-workspaces/folder-workspace-record-index'
import { withWorkspaceActivityStamps } from '@/store/slices/worktrees/session/workspace-activity-stamps'
import {
  readHiddenVmCheckouts,
  subscribeHiddenVmCheckouts,
  withoutHiddenVmWorktreesByRepo
} from '@/runtime/ephemeral-vm/vm-create-hidden-checkouts'
import { dedupePaletteWorktrees } from '@/lib/workspace/search/palette-repo-resolution'
import { getWorktreeVisitTimestamp } from '@/lib/workspace/activation/worktree-visit-recency'
import { getLiveAgentStatusByWorktreeId } from '@/lib/workspace/activity/worktree-activity-state'
import { createAgentStatusEpochSelector } from '@/lib/agent-status/evidence/agent-status-epoch-selector'
import { getAgentStatusEpochNow } from '@/lib/agent-status/evidence/agent-status-epoch-clock'
import { getFolderWorkspaceWorktree } from '../../../../../shared/folder-workspaces/folder-workspace-worktree'
import { getSettingsFocusedExecutionHostId } from '../../../../../shared/execution-host/execution-host'
import { getWorkspaceLastActiveAt } from '../../../../../shared/workspace-cleanup/workspace-last-active'
import type { LiveAgentWorktreeStatus } from '../../../../../shared/sidebar-list/feed-facts/workspace-activity-facts'
import {
  buildForkProjectBrowserSections,
  type ForkBrowserSection
} from './fork-project-browser-model'

// A string compares by value, so the browser re-renders only when a live state actually changes.
const createLiveSignatureSelector = () =>
  createAgentStatusEpochSelector(
    (state: AppState, tabsByWorktree: AppState['tabsByWorktree'], now: number) =>
      [...getLiveAgentStatusByWorktreeId(state.agentStatusByPaneKey, tabsByWorktree, now)]
        .map(([worktreeId, status]) => `${worktreeId}\t${status}`)
        .sort()
        .join('\n')
  )

function parseLiveSignature(signature: string): Map<string, LiveAgentWorktreeStatus> {
  const result = new Map<string, LiveAgentWorktreeStatus>()
  for (const line of signature ? signature.split('\n') : []) {
    const [worktreeId, status] = line.split('\t')
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: written from LiveAgentWorktreeStatus above.
    result.set(worktreeId!, status as LiveAgentWorktreeStatus)
  }
  return result
}

/** Every listed project with its workspaces, under its project group. */
export function useForkProjectBrowserSections(): ForkBrowserSection[] {
  const repos = useAppStore((s) => s.repos)
  const projectGroups = useAppStore((s) => s.projectGroups)
  const defaultHostId = useAppStore((s) => getSettingsFocusedExecutionHostId(s.settings))
  const storedWorktreesByRepo = useAppStore((s) => selectWorktreesByRepo(s))
  const folderWorkspaces = useAppStore((s) => selectFolderWorkspaces(s))
  const worktreeActivityStamps = useAppStore((s) => s.worktreeActivityStamps)
  const folderActivityStamps = useAppStore((s) => s.folderActivityStamps)
  // oxlint-disable-next-line app-store-performance/no-whole-hot-map-selector -- every row's age reads its visit; it moves only on workspace switches.
  const visits = useAppStore((s) => s.lastVisitedAtByWorktreeId)
  const hiddenVmCheckouts = useSyncExternalStore(subscribeHiddenVmCheckouts, readHiddenVmCheckouts)
  const agentStatusEpoch = useAppStore((s) => s.agentStatusEpoch)
  const agentStatusNow = getAgentStatusEpochNow(agentStatusEpoch)
  const [selectLiveSignature] = useState(createLiveSignatureSelector)
  const liveSignature = useAppStore((s) => selectLiveSignature(s, s.tabsByWorktree, agentStatusNow))

  const workspaces = useMemo(() => {
    const worktreesByRepo = withoutHiddenVmWorktreesByRepo(storedWorktreesByRepo, hiddenVmCheckouts)
    const records = dedupePaletteWorktrees([
      ...Object.values(worktreesByRepo).flat(),
      ...folderWorkspaces.map((folder) => {
        const result = resolveQualifiedIndexedFolderWorkspace(
          { folderWorkspaces, repos, projectGroups },
          folder.id
        )
        return getFolderWorkspaceWorktree(
          folder,
          result.kind === 'selected' && result.value.workspace === folder ? result.value : undefined
        )
      })
    ])
    return withWorkspaceActivityStamps(records, { worktreeActivityStamps, folderActivityStamps })
  }, [
    storedWorktreesByRepo,
    hiddenVmCheckouts,
    folderWorkspaces,
    repos,
    projectGroups,
    worktreeActivityStamps,
    folderActivityStamps
  ])

  return useMemo(() => {
    const live = parseLiveSignature(liveSignature)
    return buildForkProjectBrowserSections({
      repos,
      projectGroups,
      workspaces,
      defaultHostId,
      lastActiveAtOf: (worktree) =>
        getWorkspaceLastActiveAt(
          worktree.lastActivityAt,
          getWorktreeVisitTimestamp(visits, worktree)
        ),
      liveStatusOf: (worktree) => live.get(worktree.id)
    })
  }, [repos, projectGroups, workspaces, defaultHostId, visits, liveSignature])
}
