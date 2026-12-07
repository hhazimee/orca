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

/** The project or group a thread's section is named after. */
export type ForkAgentSectionOwner = { key: string; label: string }

const STATUS_RANK: Record<Exclude<ForkAgentSectionId, 'archived'>, number> = {
  needs: 0,
  running: 1,
  done: 2
}

type OwnerBucket = {
  owner: ForkAgentSectionOwner
  threads: { thread: AgentPaneThread; status: Exclude<ForkAgentSectionId, 'archived'> }[]
  needs: number
  running: number
  latest: number
}

function bucketState(bucket: OwnerBucket): ActivityThreadGroup['state'] {
  if (bucket.needs > 0) {
    return 'waiting'
  }
  return bucket.running > 0 ? 'working' : 'done'
}

/** One section per owner, busiest first; its dot shows the most urgent state. Inside: needs-you, running, done. Archived last. */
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
      bucket = { owner, threads: [], needs: 0, running: 0, latest: 0 }
      buckets.set(owner.key, bucket)
    }
    bucket.threads.push({ thread, status })
    bucket.needs += status === 'needs' ? 1 : 0
    bucket.running += status === 'running' ? 1 : 0
    bucket.latest = Math.max(bucket.latest, thread.latestTimestamp)
  }
  const sections: ActivityThreadGroup[] = [...buckets.values()]
    .sort((a, b) => b.needs - a.needs || b.running - a.running || b.latest - a.latest)
    .map((bucket) => ({
      key: `fork-owner:${bucket.owner.key}`,
      label: bucket.owner.label,
      state: bucketState(bucket),
      threads: bucket.threads
        .map((entry, index) => ({ ...entry, index }))
        .sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.index - b.index)
        .map((entry) => entry.thread)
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
