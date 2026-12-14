import React, { useCallback, useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { SectionCollapseAllButton } from '@/components/sidebar/worktree-list/controls/SectionCollapseAllButton'
import { useNow } from '@/lib/window-activity/use-now'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import {
  collapseForkBrowserLevel,
  expandForkBrowserLevel,
  filterForkProjectBrowserSections
} from './fork-project-browser-model'
import { useForkProjectBrowserSections } from './use-fork-project-browser-sections'
import { ForkProjectBrowserProjectRow } from './ForkProjectBrowserProjectRow'
import { ForkSidebarSearchRow } from './ForkSidebarSearchRow'

function toggled(keys: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(keys)
  if (!next.delete(key)) {
    next.add(key)
  }
  return next
}

// Child groups step in under their parent.
const DEPTH_INDENT = ['', 'pl-3', 'pl-6', 'pl-9'] as const

/** Every project under a foldable group heading; a row opens to its workspaces. */
export function ForkProjectBrowser(): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const now = useNow(30_000)
  const sections = useForkProjectBrowserSections()
  const [query, setQuery] = useState('')
  const [openKeys, setOpenKeys] = useState<ReadonlySet<string>>(() => new Set())
  const [foldedGroups, setFoldedGroups] = useState<ReadonlySet<string>>(() => new Set())
  const total = useMemo(
    () => sections.reduce((sum, section) => sum + section.projects.length, 0),
    [sections]
  )
  const visible = useMemo(
    () => filterForkProjectBrowserSections(sections, query),
    [sections, query]
  )
  const toggle = useCallback((key: string) => setOpenKeys((keys) => toggled(keys, key)), [])
  const searching = query.trim().length > 0
  const step = useCallback(
    (move: typeof collapseForkBrowserLevel) => {
      const next = move(sections, { folded: foldedGroups, open: openKeys })
      setFoldedGroups(next.folded)
      setOpenKeys(next.open)
    },
    [sections, foldedGroups, openKeys]
  )
  const placeholder = t(
    'auto.components.sidebar.fork.projectBrowser.search',
    'Search {{value0}} projects',
    { value0: total }
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ForkSidebarSearchRow value={query} onChange={setQuery} placeholder={placeholder}>
        <SectionCollapseAllButton
          allCollapsed={false}
          onToggle={() => step(collapseForkBrowserLevel)}
          collapseLabel={t(
            'auto.components.sidebar.fork.projectBrowser.collapseLevel',
            'Collapse one level'
          )}
          expandLabel=""
          alwaysShown
        />
        <SectionCollapseAllButton
          allCollapsed
          onToggle={() => step(expandForkBrowserLevel)}
          collapseLabel=""
          expandLabel={t(
            'auto.components.sidebar.fork.projectBrowser.expandLevel',
            'Expand one level'
          )}
          alwaysShown
        />
      </ForkSidebarSearchRow>
      <div className="worktree-sidebar-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1 pb-2">
        {visible.map((section) =>
          !searching && section.ancestorKeys.some((key) => foldedGroups.has(key)) ? null : (
            <section
              key={section.key}
              className={cn('pb-1', DEPTH_INDENT[Math.min(section.depth, DEPTH_INDENT.length - 1)])}
            >
              <h3 className="pt-1">
                <button
                  type="button"
                  aria-expanded={searching || !foldedGroups.has(section.key)}
                  onClick={() => setFoldedGroups((keys) => toggled(keys, section.key))}
                  className="group/heading flex h-7 w-full items-center gap-1.5 rounded-md px-2 text-left text-2xs font-semibold tracking-wider text-muted-foreground uppercase outline-none hover:bg-worktree-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                  <span className="min-w-0 truncate">
                    {section.groupName ??
                      t('auto.components.sidebar.fork.projectBrowser.noGroup', 'No group')}
                  </span>
                  <span className="shrink-0 tabular-nums">{section.total}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'ml-auto size-3.5 shrink-0 transition-transform duration-150',
                      !searching && foldedGroups.has(section.key) && '-rotate-90'
                    )}
                  />
                </button>
              </h3>
              {!searching && foldedGroups.has(section.key)
                ? null
                : section.projects.map((project) => (
                    <ForkProjectBrowserProjectRow
                      key={project.key}
                      project={project}
                      open={openKeys.has(project.key)}
                      onToggle={toggle}
                      now={now}
                      locale={locale}
                    />
                  ))}
            </section>
          )
        )}
        {visible.length === 0 && query.trim() ? (
          <p className="px-2 py-2 text-xs text-muted-foreground">
            {t('auto.components.sidebar.fork.projectBrowser.noMatches', 'No matching projects')}
          </p>
        ) : null}
      </div>
    </div>
  )
}
