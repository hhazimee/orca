import { useMemo } from 'react'
import { defineFixture } from '../../../../component-fixtures/component-fixture'
import { ActivityStatusGroupHeader } from '@/components/activity/thread-list/activity-thread-controls'
import { useTranslate } from '@/i18n/use-translate'
import { ActivityThreadCollapseContext } from '@/components/activity/thread-list/activity-thread-collapse-context'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { buildForkAgentOwnerSections, forkAgentCardPlacements } from './fork-agent-owner-sections'
import { publishForkAgentCardPlacements } from './fork-agent-card-placement-store'
import { buildForkAgentSections, FORK_ARCHIVED_SECTION_KEY } from './fork-agent-sections'
import { ForkAgentsListContext } from './fork-agents-list-context'
import { ForkAgentCard } from './ForkAgentCard'
import { ForkAgentOwnerHeader } from './ForkAgentOwnerHeader'
import {
  FORK_FIXTURE_ARCHIVED_AT,
  FORK_FIXTURE_PROJECT_GROUPS,
  FORK_FIXTURE_THREADS
} from './fork-agent-card-data-fixture'

const noop = (): void => {}

// Hover-only actions are hidden without a pointer; this shows them for the screenshot.
const SHOW_HOVER_ACTIONS =
  '[&_[data-activity-thread-control]]:!pointer-events-auto [&_[data-activity-thread-control]]:!visible [&_[data-activity-thread-control]]:!opacity-100'

function Card({ thread, hovered = false }: { thread: AgentPaneThread; hovered?: boolean }) {
  return (
    <div className={hovered ? SHOW_HOVER_ACTIONS : undefined}>
      <ForkAgentCard
        thread={thread}
        selected={false}
        onSelect={noop}
        onJump={noop}
        onMarkRead={noop}
        onMarkUnread={noop}
        onClear={thread.currentAgentState ? undefined : noop}
        canJump
        compactMode
        showJumpAction={false}
      />
    </div>
  )
}

const T = FORK_FIXTURE_THREADS
const ROW_CONTEXT = { showProject: false, nested: false, archivedAt: FORK_FIXTURE_ARCHIVED_AT }
const ALL_PROJECTS_CONTEXT = {
  showProject: true,
  nested: false,
  archivedAt: FORK_FIXTURE_ARCHIVED_AT
}
const BY_PROJECT_CONTEXT = {
  showProject: false,
  nested: true,
  archivedAt: FORK_FIXTURE_ARCHIVED_AT
}

export const states = defineFixture({
  width: 300,
  store: { projectGroups: FORK_FIXTURE_PROJECT_GROUPS },
  render: () => (
    <ForkAgentsListContext.Provider value={ROW_CONTEXT}>
      <div className="space-y-0.5 bg-worktree-sidebar p-1 text-foreground">
        <Card thread={T.shell} hovered />
        <Card thread={T.approval} />
        <Card thread={T.answer} />
        <Card thread={T.done} />
        <Card thread={T.stopped} />
        <Card thread={T.folder} />
        <Card thread={T.archived} hovered />
      </div>
    </ForkAgentsListContext.Provider>
  )
})

function Panel({ byProject = false }: { byProject?: boolean }) {
  const t = useTranslate()
  const sections = byProject
    ? buildForkAgentOwnerSections(Object.values(T), FORK_FIXTURE_ARCHIVED_AT, t, (thread) => ({
        key: thread.worktree.repoId,
        label: thread.repo?.displayName ?? 'notes'
      }))
    : buildForkAgentSections(Object.values(T), FORK_FIXTURE_ARCHIVED_AT, t)
  publishForkAgentCardPlacements(forkAgentCardPlacements(sections))
  // The second project shows folded.
  const foldedKey = byProject ? (sections[1]?.key ?? null) : null
  const collapse = useMemo(
    () => ({
      collapsedGroupKeys: new Set(foldedKey ? [foldedKey] : []),
      onToggleGroupCollapse: noop
    }),
    [foldedKey]
  )
  const folded = collapse.collapsedGroupKeys
  return (
    <ActivityThreadCollapseContext.Provider value={collapse}>
      <ForkAgentsListContext.Provider value={byProject ? BY_PROJECT_CONTEXT : ALL_PROJECTS_CONTEXT}>
        <div className="flex flex-col bg-worktree-sidebar text-foreground">
          <div className="p-1">
            {sections.map((section) => {
              const collapsed = section.key === FORK_ARCHIVED_SECTION_KEY || folded.has(section.key)
              return (
                <div key={section.key}>
                  {byProject && section.key !== FORK_ARCHIVED_SECTION_KEY ? (
                    <ForkAgentOwnerHeader group={section} />
                  ) : (
                    <div className="pb-1">
                      <ActivityStatusGroupHeader
                        group={section}
                        collapsed={collapsed}
                        onToggle={noop}
                      />
                    </div>
                  )}
                  {collapsed
                    ? null
                    : section.threads.map((thread) => (
                        <div key={thread.paneKey} className="pb-0.5">
                          <Card thread={thread} />
                        </div>
                      ))}
                </div>
              )
            })}
          </div>
        </div>
      </ForkAgentsListContext.Provider>
    </ActivityThreadCollapseContext.Provider>
  )
}

export const panel = defineFixture({
  width: 300,
  store: { projectGroups: FORK_FIXTURE_PROJECT_GROUPS },
  render: () => <Panel />
})

export const panelByProject = defineFixture({
  width: 300,
  store: { projectGroups: FORK_FIXTURE_PROJECT_GROUPS },
  render: () => <Panel byProject />
})
