import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { ProjectGroup } from '../../../../../shared/project/groups/project-group-types'
import {
  getRepoExecutionHostIdOrDefault,
  type ExecutionHostId
} from '../../../../../shared/execution-host/execution-host'
import { isRepoHiddenFromProjects } from '../../../../../shared/project/catalog/hidden-projects'
import { projectGroupIdFromRepoId } from '../../../../../shared/folder-workspaces/folder-workspace-worktree'
import {
  strongerLiveAgentStatus,
  type LiveAgentWorktreeStatus
} from '../../../../../shared/sidebar-list/feed-facts/workspace-activity-facts'
import { getPaletteWorktreeExecutionHostId } from '@/lib/workspace/search/palette-repo-resolution'

export type ForkBrowserWorkspace = { worktree: Worktree; lastActiveAt: number }

export type ForkBrowserProject = {
  key: string
  name: string
  repo: Repo | null
  /** Set for a project group's folder workspaces, which have no repo. */
  folderGroup: ProjectGroup | null
  workspaces: ForkBrowserWorkspace[]
  lastActiveAt: number
  liveStatus: LiveAgentWorktreeStatus | null
}

/** `groupName` null is the trailing "No group" section. */
export type ForkBrowserSection = {
  key: string
  groupName: string | null
  projects: ForkBrowserProject[]
}

type BuildInput = {
  repos: readonly Repo[]
  projectGroups: readonly ProjectGroup[]
  workspaces: readonly Worktree[]
  defaultHostId: ExecutionHostId
  lastActiveAtOf: (worktree: Worktree) => number
  liveStatusOf: (worktree: Worktree) => LiveAgentWorktreeStatus | undefined
}

const NO_GROUP_KEY = '\0no-group'

// Repo ids repeat across hosts, so a project is its host plus its repo id.
const projectKey = (hostId: ExecutionHostId, repoId: string): string => `${hostId}\n${repoId}`

function byRecency(a: ForkBrowserProject, b: ForkBrowserProject): number {
  return b.lastActiveAt - a.lastActiveAt || a.name.localeCompare(b.name)
}

export function buildForkProjectBrowserSections(input: BuildInput): ForkBrowserSection[] {
  const { defaultHostId } = input
  const groupsById = new Map(input.projectGroups.map((group) => [group.id, group]))
  const projects = new Map<string, ForkBrowserProject>()
  const keysByRepoId = new Map<string, string[]>()
  for (const repo of input.repos) {
    if (isRepoHiddenFromProjects(repo)) {
      continue
    }
    const key = projectKey(getRepoExecutionHostIdOrDefault(repo, defaultHostId), repo.id)
    projects.set(key, {
      key,
      name: repo.displayName,
      repo,
      folderGroup: null,
      workspaces: [],
      lastActiveAt: 0,
      liveStatus: null
    })
    keysByRepoId.set(repo.id, [...(keysByRepoId.get(repo.id) ?? []), key])
  }

  for (const worktree of input.workspaces) {
    if (worktree.isArchived || worktree.isBare) {
      continue
    }
    const project = resolveProject(worktree, input, projects, keysByRepoId, groupsById)
    if (!project) {
      continue
    }
    const lastActiveAt = input.lastActiveAtOf(worktree)
    project.workspaces.push({ worktree, lastActiveAt })
    project.lastActiveAt = Math.max(project.lastActiveAt, lastActiveAt)
    const live = input.liveStatusOf(worktree)
    if (live) {
      project.liveStatus = strongerLiveAgentStatus(project.liveStatus, live)
    }
  }

  const sections = new Map<string, ForkBrowserSection>()
  for (const project of projects.values()) {
    project.workspaces.sort((a, b) => b.lastActiveAt - a.lastActiveAt)
    const groupId = project.folderGroup?.id ?? project.repo?.projectGroupId ?? null
    const group = groupId ? groupsById.get(groupId) : undefined
    const key = group?.id ?? NO_GROUP_KEY
    let section = sections.get(key)
    if (!section) {
      section = { key, groupName: group?.name ?? null, projects: [] }
      sections.set(key, section)
    }
    section.projects.push(project)
  }
  for (const section of sections.values()) {
    section.projects.sort(byRecency)
  }
  return [...sections.values()].sort((a, b) => {
    if (a.groupName === null || b.groupName === null) {
      return a.groupName === null ? (b.groupName === null ? 0 : 1) : -1
    }
    return a.groupName.localeCompare(b.groupName)
  })
}

function resolveProject(
  worktree: Worktree,
  input: BuildInput,
  projects: Map<string, ForkBrowserProject>,
  keysByRepoId: ReadonlyMap<string, string[]>,
  groupsById: ReadonlyMap<string, ProjectGroup>
): ForkBrowserProject | null {
  const folderGroupId = projectGroupIdFromRepoId(worktree.repoId)
  if (folderGroupId) {
    const group = groupsById.get(folderGroupId)
    if (!group) {
      return null
    }
    const key = projectKey(worktree.hostId ?? input.defaultHostId, worktree.repoId)
    let project = projects.get(key)
    if (!project) {
      project = {
        key,
        name: group.name,
        repo: null,
        folderGroup: group,
        workspaces: [],
        lastActiveAt: 0,
        liveStatus: null
      }
      projects.set(key, project)
    }
    return project
  }
  const keys = keysByRepoId.get(worktree.repoId)
  if (!keys) {
    return null
  }
  const hostId = getPaletteWorktreeExecutionHostId(worktree)
  if (hostId) {
    return projects.get(projectKey(hostId, worktree.repoId)) ?? null
  }
  // An unstamped row belongs to its project's only copy, else to the default host's.
  return (
    projects.get(keys.length === 1 ? keys[0]! : projectKey(input.defaultHostId, worktree.repoId)) ??
    null
  )
}

export function filterForkProjectBrowserSections(
  sections: readonly ForkBrowserSection[],
  query: string
): readonly ForkBrowserSection[] {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return sections
  }
  return sections
    .map((section) => ({
      ...section,
      projects: section.projects.filter((project) => project.name.toLowerCase().includes(needle))
    }))
    .filter((section) => section.projects.length > 0)
}
