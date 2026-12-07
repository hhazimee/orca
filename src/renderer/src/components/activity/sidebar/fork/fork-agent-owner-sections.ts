import type { Translate } from '@/i18n/use-translate'
import type {
  ActivityThreadGroup,
  AgentPaneThread
} from '@/components/activity/threads/activity-thread-types'
import {
  FORK_SECTION_KEYS,
  forkAgentSectionId,
  forkAgentSectionLabel,
  type ForkAgentSectionId
} from './fork-agent-sections'

export const FORK_OWNER_SECTION_PREFIX = 'fork-owner:'

/** The project or group a thread's section is named after. */
export type ForkAgentSectionOwner = { key: string; label: string }

export type ForkLiveStatus = Exclude<ForkAgentSectionId, 'archived'>

/** How a card sits in its section: first of its workspace (shows the branch) and the section's tone. */
export type ForkAgentCardPlacement = { branchLead: boolean; tone: ForkLiveStatus }

const STATUS_RANK: Record<ForkLiveStatus, number> = { needs: 0, running: 1, done: 2 }

type Entry = { thread: AgentPaneThread; status: ForkLiveStatus }

type OwnerBucket = {
  owner: ForkAgentSectionOwner
  entries: Entry[]
  needs: number
  running: number
  latest: number
}

const TONE_STATE: Record<ForkLiveStatus, ActivityThreadGroup['state']> = {
  needs: 'waiting',
  running: 'working',
  done: 'done'
}

function bucketTone(bucket: OwnerBucket): ForkLiveStatus {
  if (bucket.needs > 0) {
    return 'needs'
  }
  return bucket.running > 0 ? 'running' : 'done'
}

// Workspaces ordered by their most urgent agent, then most recent; agents inside by status.
function orderByWorkspace(entries: Entry[]): Entry[] {
  const workspaces = new Map<string, { entries: Entry[]; rank: number; latest: number }>()
  for (const entry of entries) {
    const key = entry.thread.worktree.id
    let workspace = workspaces.get(key)
    if (!workspace) {
      workspace = { entries: [], rank: STATUS_RANK.done, latest: 0 }
      workspaces.set(key, workspace)
    }
    workspace.entries.push(entry)
    workspace.rank = Math.min(workspace.rank, STATUS_RANK[entry.status])
    workspace.latest = Math.max(workspace.latest, entry.thread.latestTimestamp)
  }
  return [...workspaces.values()]
    .sort((a, b) => a.rank - b.rank || b.latest - a.latest)
    .flatMap((workspace) =>
      workspace.entries
        .map((entry, index) => ({ entry, index }))
        .sort(
          (a, b) => STATUS_RANK[a.entry.status] - STATUS_RANK[b.entry.status] || a.index - b.index
        )
        .map(({ entry }) => entry)
    )
}

/** One section per owner, busiest first. Inside: agents by workspace. Archived last. */
export function buildForkAgentOwnerSections(
  threads: readonly AgentPaneThread[],
  archivedAt: Readonly<Record<string, number>>,
  t: Translate,
  ownerOf: (thread: AgentPaneThread) => ForkAgentSectionOwner
): ActivityThreadGroup[] {
  const buckets = new Map<string, OwnerBucket>()
  const archived: AgentPaneThread[] = []
  for (const thread of threads) {
    const status = forkAgentSectionId(thread, archivedAt)
    if (status === 'archived') {
      archived.push(thread)
      continue
    }
    const owner = ownerOf(thread)
    let bucket = buckets.get(owner.key)
    if (!bucket) {
      bucket = { owner, entries: [], needs: 0, running: 0, latest: 0 }
      buckets.set(owner.key, bucket)
    }
    bucket.entries.push({ thread, status })
    bucket.needs += status === 'needs' ? 1 : 0
    bucket.running += status === 'running' ? 1 : 0
    bucket.latest = Math.max(bucket.latest, thread.latestTimestamp)
  }
  const sections: ActivityThreadGroup[] = [...buckets.values()]
    .sort((a, b) => b.needs - a.needs || b.running - a.running || b.latest - a.latest)
    .map((bucket) => ({
      key: `${FORK_OWNER_SECTION_PREFIX}${bucket.owner.key}`,
      label: bucket.owner.label,
      state: TONE_STATE[bucketTone(bucket)],
      threads: orderByWorkspace(bucket.entries).map((entry) => entry.thread)
    }))
  if (archived.length > 0) {
    sections.push({
      key: FORK_SECTION_KEYS.archived,
      label: forkAgentSectionLabel('archived', t),
      threads: archived
    })
  }
  return sections
}

/** Placement of every card in an owner section, keyed by paneKey. */
export function forkAgentCardPlacements(
  sections: readonly ActivityThreadGroup[]
): Map<string, ForkAgentCardPlacement> {
  const placements = new Map<string, ForkAgentCardPlacement>()
  for (const section of sections) {
    if (!section.key.startsWith(FORK_OWNER_SECTION_PREFIX)) {
      continue
    }
    const tone: ForkLiveStatus =
      section.state === 'waiting' ? 'needs' : section.state === 'working' ? 'running' : 'done'
    let previousWorkspace: string | null = null
    for (const thread of section.threads) {
      const workspace = thread.worktree.id
      placements.set(thread.paneKey, { branchLead: workspace !== previousWorkspace, tone })
      previousWorkspace = workspace
    }
  }
  return placements
}
