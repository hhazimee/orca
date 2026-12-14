import type { Repo } from '../../../../../shared/repository/repo-types'
import type { Worktree } from '../../../../../shared/worktree/types'
import type { ProjectGroup } from '../../../../../shared/project/groups/project-group-types'
import {
  getRepoExecutionHostId,
  LOCAL_EXECUTION_HOST_ID,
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

/** `groupName` null is the trailing "No group" section. Child groups follow their parent. */
export type ForkBrowserSection = {
  key: string
  groupName: string | null
  projects: ForkBrowserProject[]
  depth: number
  /** Enclosing groups, outermost first; folding any of them hides this section. */
  ancestorKeys: string[]
  /** Projects here and in every child group. */
  total: number
}

type BuildInput = {
  repos: readonly Repo[]
  projectGroups: readonly ProjectGroup[]
  workspaces: readonly Worktree[]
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
  const groupsById = new Map(input.projectGroups.map((group) => [group.id, group]))
  const projects = new Map<string, ForkBrowserProject>()
  const keysByRepoId = new Map<string, string[]>()
  for (const repo of input.repos) {
    if (isRepoHiddenFromProjects(repo)) {
      continue
    }
    const key = projectKey(getRepoExecutionHostId(repo), repo.id)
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
    const project = resolveProject(worktree, projects, keysByRepoId, groupsById)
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

  const projectsByGroup = new Map<string, ForkBrowserProject[]>()
  for (const project of projects.values()) {
    project.workspaces.sort((a, b) => b.lastActiveAt - a.lastActiveAt)
    const groupId = project.folderGroup?.id ?? project.repo?.projectGroupId ?? null
    const key = groupId && groupsById.has(groupId) ? groupId : NO_GROUP_KEY
    projectsByGroup.set(key, [...(projectsByGroup.get(key) ?? []), project])
  }
  for (const list of projectsByGroup.values()) {
    list.sort(byRecency)
  }
  return nestSections(projectsByGroup, groupsById)
}

function parentOf(group: ProjectGroup, groupsById: ReadonlyMap<string, ProjectGroup>) {
  return group.parentGroupId ? groupsById.get(group.parentGroupId) : undefined
}

// Groups with projects plus their ancestors, depth first by name; "No group" last.
function nestSections(
  projectsByGroup: ReadonlyMap<string, ForkBrowserProject[]>,
  groupsById: ReadonlyMap<string, ProjectGroup>
): ForkBrowserSection[] {
  const shown = new Set<string>()
  for (const id of projectsByGroup.keys()) {
    for (let group = groupsById.get(id); group && !shown.has(group.id);) {
      shown.add(group.id)
      group = parentOf(group, groupsById)
    }
  }
  const children = new Map<string | null, ProjectGroup[]>()
  for (const id of shown) {
    const group = groupsById.get(id)!
    const parent = parentOf(group, groupsById)
    const parentKey = parent && shown.has(parent.id) ? parent.id : null
    children.set(parentKey, [...(children.get(parentKey) ?? []), group])
  }
  const sections: ForkBrowserSection[] = []
  const visit = (parentKey: string | null, ancestorKeys: string[]): number => {
    let total = 0
    const groups = (children.get(parentKey) ?? []).sort((a, b) => a.name.localeCompare(b.name))
    for (const group of groups) {
      const own = projectsByGroup.get(group.id) ?? []
      const section: ForkBrowserSection = {
        key: group.id,
        groupName: group.name,
        projects: own,
        depth: ancestorKeys.length,
        ancestorKeys,
        total: own.length
      }
      sections.push(section)
      section.total += visit(group.id, [...ancestorKeys, group.id])
      total += section.total
    }
    return total
  }
  visit(null, [])
  const ungrouped = projectsByGroup.get(NO_GROUP_KEY)
  if (ungrouped) {
    sections.push({
      key: NO_GROUP_KEY,
      groupName: null,
      projects: ungrouped,
      depth: 0,
      ancestorKeys: [],
      total: ungrouped.length
    })
  }
  return sections
}

function resolveProject(
  worktree: Worktree,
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
    const key = projectKey(worktree.hostId ?? LOCAL_EXECUTION_HOST_ID, worktree.repoId)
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
  // An unstamped row belongs to its project's only copy, else to the local copy.
  return (
    projects.get(
      keys.length === 1 ? keys[0]! : projectKey(LOCAL_EXECUTION_HOST_ID, worktree.repoId)
    ) ?? null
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
  const matched = sections.map((section) => ({
    ...section,
    projects: section.projects.filter((project) => project.name.toLowerCase().includes(needle))
  }))
  // Keep a group that matches, and every group above it so the path still reads.
  const kept = new Set<string>()
  for (const section of matched) {
    if (section.projects.length > 0) {
      kept.add(section.key)
      section.ancestorKeys.forEach((key) => kept.add(key))
    }
  }
  return matched.filter((section) => kept.has(section.key))
}

/** Folded group keys and open project keys. */
export type ForkBrowserFolds = { folded: ReadonlySet<string>; open: ReadonlySet<string> }

const shownSections = (sections: readonly ForkBrowserSection[], folded: ReadonlySet<string>) =>
  sections.filter((section) => !section.ancestorKeys.some((key) => folded.has(key)))

/** Folds the deepest open level: open projects first, then the innermost open groups. */
export function collapseForkBrowserLevel(
  sections: readonly ForkBrowserSection[],
  folds: ForkBrowserFolds
): ForkBrowserFolds {
  if (folds.open.size > 0) {
    return { folded: folds.folded, open: new Set() }
  }
  const openGroups = shownSections(sections, folds.folded).filter(
    (section) => !folds.folded.has(section.key)
  )
  if (openGroups.length === 0) {
    return folds
  }
  const depth = Math.max(...openGroups.map((section) => section.depth))
  const folded = new Set(folds.folded)
  openGroups.filter((section) => section.depth === depth).forEach((s) => folded.add(s.key))
  return { folded, open: folds.open }
}

/** Opens the outermost folded level; with every group open, opens every project. */
export function expandForkBrowserLevel(
  sections: readonly ForkBrowserSection[],
  folds: ForkBrowserFolds
): ForkBrowserFolds {
  const shown = shownSections(sections, folds.folded)
  const foldedGroups = shown.filter((section) => folds.folded.has(section.key))
  if (foldedGroups.length > 0) {
    const depth = Math.min(...foldedGroups.map((section) => section.depth))
    const folded = new Set(folds.folded)
    foldedGroups.filter((section) => section.depth === depth).forEach((s) => folded.delete(s.key))
    return { folded, open: folds.open }
  }
  const open = new Set(
    shown.flatMap((section) =>
      section.projects.filter((p) => p.workspaces.length > 0).map((p) => p.key)
    )
  )
  return { folded: folds.folded, open }
}
