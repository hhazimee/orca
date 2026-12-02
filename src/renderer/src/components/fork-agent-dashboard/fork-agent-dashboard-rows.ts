import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import {
  forkAgentSectionId,
  type ForkAgentSectionId
} from '@/components/activity/sidebar/fork/fork-agent-sections'
import {
  forkProjectKey,
  forkThreadProjectKey
} from '@/components/activity/sidebar/fork/fork-agents-project-key'
import { forkOpenChats } from '@/components/sidebar/worktree-list/fork/fork-project-chat-index'
import type { Repo } from '../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../shared/worktree/types'
import type { ProjectGroup } from '../../../../shared/project/groups/project-group-types'
import type { FolderWorkspace } from '../../../../shared/folder-workspaces/folder-workspace-types'
import type { ProjectOrderBy } from '../../../../shared/ui-chrome/ui-chrome-types'
import {
  getRepoExecutionHostIdOrDefault,
  type ExecutionHostId,
  type ExecutionHostScope
} from '../../../../shared/execution-host/execution-host'
import {
  folderWorkspaceRepoId,
  getFolderWorkspaceWorktreeHostId
} from '../../../../shared/folder-workspaces/folder-workspace-worktree'
import { relativePathInsideRoot } from '../../../../shared/file-access/cross-platform-path'
import { withoutHiddenRepos } from '../../../../shared/project/catalog/hidden-projects'
import {
  filterFolderWorkspacesForVisibleHosts,
  filterProjectGroupsForVisibleHosts,
  filterReposForVisibleHosts,
  getProjectGroupExecutionHostIdForRows,
  getVisibleSidebarHostIdSet
} from '../../../../shared/sidebar-list/hosts/host-filtering'
import { walkProjectGroupTree } from '../../../../shared/sidebar-list/sections/project-group-tree'
import { getLogicalRepoOrderRankById } from '../../../../shared/sidebar-list/sections/project-section-order'
import {
  getProjectHeaderRevealTarget,
  type ProjectGroupingModel,
  type ProjectSectionEntry
} from '../../../../shared/sidebar-list/sections/project-grouping-index'
import { getProjectGroupHeaderKey } from '../../../../shared/sidebar-list/sections/group-keys'
import { getIndexedRepoMap } from '@/store/repos/repository-catalog-index'

export type ForkDashboardSection = Exclude<ForkAgentSectionId, 'archived'>

export const FORK_DASHBOARD_SECTIONS: readonly ForkDashboardSection[] = ['needs', 'running', 'done']

export type ForkDashboardChat = { thread: AgentPaneThread; section: ForkDashboardSection }

export type ForkDashboardProjectRow = {
  kind: 'project'
  key: string
  label: string
  repo: Repo | null
  folderGroup: ProjectGroup | null
  relativePath: string | null
  depth: number
  /** The sidebar row this project opens to. */
  revealRowKey: string
  chats: ForkDashboardChat[]
  counts: Record<ForkDashboardSection, number>
  lastActivityAt: number | null
}

export type ForkDashboardGroupRow = {
  kind: 'group'
  key: string
  group: ProjectGroup
  depth: number
}

export type ForkDashboardRow = ForkDashboardGroupRow | ForkDashboardProjectRow

export type ForkDashboardRowsArgs = {
  threads: readonly AgentPaneThread[]
  archivedAt: Readonly<Record<string, number>>
  defaultHostId: ExecutionHostId
  repos: readonly Repo[]
  projectGroups: readonly ProjectGroup[]
  folderWorkspaces: readonly FolderWorkspace[]
  projectOrderBy: ProjectOrderBy
  /** Only read for 'recent' project order. */
  worktreesByRepo: Readonly<Record<string, Worktree[]>> | null
  projectGrouping: ProjectGroupingModel | undefined
  visibleWorkspaceHostIds: readonly ExecutionHostId[] | null
  workspaceHostScope: ExecutionHostScope
}

const SECTION_RANK: Record<ForkDashboardSection, number> = { needs: 0, running: 1, done: 2 }
const NO_WORKTREES: Worktree[] = []

/** Nearest group up the tree that was imported from a folder. */
function nearestParentPath(
  groupId: string | null | undefined,
  groupsById: ReadonlyMap<string, ProjectGroup>
): string | null {
  const seen = new Set<string>()
  let group = groupId ? groupsById.get(groupId) : undefined
  while (group && !seen.has(group.id)) {
    if (group.parentPath) {
      return group.parentPath
    }
    seen.add(group.id)
    group = group.parentGroupId ? groupsById.get(group.parentGroupId) : undefined
  }
  return null
}

export function forkProjectRelativePath(
  path: string,
  groupId: string | null | undefined,
  groupsById: ReadonlyMap<string, ProjectGroup>
): string | null {
  const root = nearestParentPath(groupId, groupsById)
  const relative = root ? relativePathInsideRoot(root, path) : null
  return relative ? relative : null
}

function projectRow(
  base: Omit<ForkDashboardProjectRow, 'kind' | 'chats' | 'counts' | 'lastActivityAt'>,
  chats: readonly ForkDashboardChat[]
): ForkDashboardProjectRow {
  const counts: Record<ForkDashboardSection, number> = { needs: 0, running: 0, done: 0 }
  for (const chat of chats) {
    counts[chat.section] += 1
  }
  // Chats arrive newest first; the stable sort keeps that inside each section.
  const ordered = [...chats].sort((a, b) => SECTION_RANK[a.section] - SECTION_RANK[b.section])
  return {
    kind: 'project',
    ...base,
    // A path that only repeats the name adds nothing.
    relativePath: base.relativePath === base.label ? null : base.relativePath,
    chats: ordered,
    counts,
    lastActivityAt: chats[0]?.thread.latestTimestamp ?? null
  }
}

type DashboardEntry = ProjectSectionEntry<Worktree, Repo>

/** One row per project in sidebar order, under its project group headers. */
export function buildForkDashboardRows(args: ForkDashboardRowsArgs): ForkDashboardRow[] {
  const { defaultHostId } = args
  const chatsByKey = new Map<string, ForkDashboardChat[]>()
  for (const thread of forkOpenChats(args.threads, args.archivedAt)) {
    const section = forkAgentSectionId(thread, args.archivedAt)
    if (section === 'archived') {
      continue
    }
    const key = forkThreadProjectKey(thread, defaultHostId)
    const list = chatsByKey.get(key)
    if (list) {
      list.push({ thread, section })
    } else {
      chatsByKey.set(key, [{ thread, section }])
    }
  }

  const visibleHostIdSet = getVisibleSidebarHostIdSet(
    args.visibleWorkspaceHostIds,
    args.workspaceHostScope
  )
  const repos = withoutHiddenRepos(
    filterReposForVisibleHosts(args.repos, visibleHostIdSet, defaultHostId)
  )
  const projectGroups = filterProjectGroupsForVisibleHosts(
    args.projectGroups,
    visibleHostIdSet,
    defaultHostId
  )
  const folderWorkspaces = filterFolderWorkspacesForVisibleHosts(
    args.folderWorkspaces,
    args.projectGroups,
    visibleHostIdSet,
    defaultHostId
  ).filter((workspace) => !workspace.isArchived)
  const groupsById = new Map(args.projectGroups.map((group) => [group.id, group]))
  const foldersByGroupId = new Map<string, FolderWorkspace[]>()
  for (const workspace of folderWorkspaces) {
    const list = foldersByGroupId.get(workspace.projectGroupId)
    if (list) {
      list.push(workspace)
    } else {
      foldersByGroupId.set(workspace.projectGroupId, [workspace])
    }
  }
  const folderCountByGroupId = new Map(
    [...foldersByGroupId].map(([groupId, list]) => [groupId, list.length])
  )

  const repoMap = getIndexedRepoMap(args.repos)
  const entries: [string, DashboardEntry][] = repos.map((repo) => [
    forkProjectKey(getRepoExecutionHostIdOrDefault(repo, defaultHostId), repo.id),
    {
      label: repo.displayName,
      items:
        args.projectOrderBy === 'recent'
          ? (args.worktreesByRepo?.[repo.id] ?? NO_WORKTREES)
          : NO_WORKTREES,
      repo,
      repoIds: new Set([repo.id])
    }
  ])

  const rows: ForkDashboardRow[] = []
  const pushFolderRow = (group: ProjectGroup, depth: number): void => {
    const repoId = folderWorkspaceRepoId(group.id)
    const workspaces = foldersByGroupId.get(group.id) ?? []
    const keys = new Set([
      forkProjectKey(getProjectGroupExecutionHostIdForRows(group, defaultHostId), repoId),
      ...workspaces.map((workspace) =>
        forkProjectKey(getFolderWorkspaceWorktreeHostId(workspace), repoId)
      )
    ])
    const chats = [...keys]
      .flatMap((key) => chatsByKey.get(key) ?? [])
      .sort((a, b) => b.thread.latestTimestamp - a.thread.latestTimestamp)
    if (workspaces.length === 0 && chats.length === 0) {
      return
    }
    const only = workspaces.length === 1 ? workspaces[0] : null
    rows.push(
      projectRow(
        {
          key: [...keys][0],
          label: only ? only.name : group.name,
          repo: null,
          folderGroup: group,
          relativePath: only
            ? forkProjectRelativePath(only.folderPath, group.id, groupsById)
            : null,
          depth,
          revealRowKey: getProjectGroupHeaderKey(group.id)
        },
        chats
      )
    )
  }

  walkProjectGroupTree(
    {
      entries,
      projectGroups,
      folderCountByGroupId,
      projectOrderBy: args.projectOrderBy,
      repoOrder: getLogicalRepoOrderRankById(args.repos.map((repo) => repo.id))
    },
    {
      group: (group, depth) => {
        rows.push({ kind: 'group', key: getProjectGroupHeaderKey(group.id), group, depth })
        // Folders come before the group's projects, as in the sidebar.
        pushFolderRow(group, depth + 1)
        return true
      },
      projects: (projectEntries, depth) => {
        for (const [key, entry] of projectEntries) {
          const repo = entry.repo
          if (!repo) {
            continue
          }
          rows.push(
            projectRow(
              {
                key,
                label: entry.label,
                repo,
                folderGroup: null,
                relativePath: forkProjectRelativePath(repo.path, repo.projectGroupId, groupsById),
                depth,
                revealRowKey: getProjectHeaderRevealTarget(repo.id, repoMap, args.projectGrouping)
                  .key
              },
              chatsByKey.get(key) ?? []
            )
          )
        }
      }
    }
  )
  return rows
}
