import React, { useContext, useMemo } from 'react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/class-names'
import { RepoMark } from '@/components/repo/RepoMark'
import { useTranslate } from '@/i18n/use-translate'
import type { ActivityThreadGroup } from '@/components/activity/threads/activity-thread-types'
import { forkAgentSectionId, forkAgentSectionLabel } from './fork-agent-sections'
import { forkSectionDotClass, forkSectionTextClass } from './fork-agent-section-tone'
import { ForkAgentsListContext } from './fork-agents-list-context'
import { FORK_OWNER_SECTION_PREFIX } from './fork-agent-owner-sections'
import { forkProjectGroupMark, useForkThreadProject } from './use-fork-thread-project'

const GROUP_KEY_PREFIX = `${FORK_OWNER_SECTION_PREFIX}group:`

function OwnerCount({
  tone,
  count
}: {
  tone: 'needs' | 'running'
  count: number
}): React.JSX.Element | null {
  const t = useTranslate()
  if (count === 0) {
    return null
  }
  const label = forkAgentSectionLabel(tone, t)
  return (
    <span
      title={label}
      aria-label={`${count} ${label}`}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums',
        forkSectionTextClass(tone)
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', forkSectionDotClass(tone))} />
      {count}
    </span>
  )
}

/** Always-open project or group heading: mark, name, and what needs you or is running inside. */
export function ForkAgentOwnerHeader({ group }: { group: ActivityThreadGroup }): React.JSX.Element {
  const archivedAt = useContext(ForkAgentsListContext)?.archivedAt
  const groupId = group.key.startsWith(GROUP_KEY_PREFIX)
    ? group.key.slice(GROUP_KEY_PREFIX.length)
    : null
  const projectGroup = useAppStore((s) =>
    groupId ? s.projectGroups.find((entry) => entry.id === groupId) : undefined
  )
  const threadProject = useForkThreadProject(groupId ? null : (group.threads[0] ?? null))
  const mark = projectGroup ? forkProjectGroupMark(projectGroup) : threadProject
  const counts = useMemo(() => {
    let needs = 0
    let running = 0
    for (const thread of group.threads) {
      const id = forkAgentSectionId(thread, archivedAt ?? {})
      needs += id === 'needs' ? 1 : 0
      running += id === 'running' ? 1 : 0
    }
    return { needs, running }
  }, [group.threads, archivedAt])

  return (
    <div role="heading" aria-level={3} className="flex h-9 items-end pt-1">
      <div
        className={cn(
          'flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-1.5',
          counts.needs > 0 && 'bg-agent-question/10'
        )}
      >
        {mark ? <RepoMark repo={mark} /> : null}
        <span className="min-w-0 flex-1 truncate text-sm font-semibold leading-5 text-foreground">
          {group.label}
        </span>
        <span className="flex h-5 shrink-0 items-center gap-2.5">
          <OwnerCount tone="needs" count={counts.needs} />
          <OwnerCount tone="running" count={counts.running} />
        </span>
      </div>
    </div>
  )
}
