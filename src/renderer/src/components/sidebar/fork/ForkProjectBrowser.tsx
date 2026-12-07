import React, { useCallback, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useNow } from '@/lib/window-activity/use-now'
import { useIntlLocale, useTranslate } from '@/i18n/use-translate'
import { filterForkProjectBrowserSections } from './fork-project-browser-model'
import { useForkProjectBrowserSections } from './use-fork-project-browser-sections'
import { ForkProjectBrowserProjectRow } from './ForkProjectBrowserProjectRow'

/** Every project under its group heading; a row opens to its workspaces. */
export function ForkProjectBrowser(): React.JSX.Element {
  const t = useTranslate()
  const locale = useIntlLocale()
  const now = useNow(30_000)
  const sections = useForkProjectBrowserSections()
  const [query, setQuery] = useState('')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const total = useMemo(
    () => sections.reduce((sum, section) => sum + section.projects.length, 0),
    [sections]
  )
  const visible = useMemo(
    () => filterForkProjectBrowserSections(sections, query),
    [sections, query]
  )
  const toggle = useCallback((key: string) => {
    setOpenKey((current) => (current === key ? null : key))
  }, [])
  const placeholder = t(
    'auto.components.sidebar.fork.projectBrowser.search',
    'Search {{value0}} projects',
    { value0: total }
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative mx-2 mt-1 mb-2 shrink-0">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          value={query}
          placeholder={placeholder}
          aria-label={placeholder}
          density="compact"
          inset="leadingIcon"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape' && query && !event.nativeEvent.isComposing) {
              event.preventDefault()
              setQuery('')
            }
          }}
        />
      </div>
      <div className="worktree-sidebar-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-1 pb-2">
        {visible.map((section) => (
          <section key={section.key} className="pb-1">
            <h3 className="flex items-center gap-1.5 px-2 pt-2 pb-1 text-2xs font-semibold tracking-wider text-muted-foreground uppercase">
              <span className="min-w-0 truncate">
                {section.groupName ??
                  t('auto.components.sidebar.fork.projectBrowser.noGroup', 'No group')}
              </span>
              <span className="shrink-0 tabular-nums">{section.projects.length}</span>
            </h3>
            {section.projects.map((project) => (
              <ForkProjectBrowserProjectRow
                key={project.key}
                project={project}
                open={openKey === project.key}
                onToggle={toggle}
                now={now}
                locale={locale}
              />
            ))}
          </section>
        ))}
        {visible.length === 0 && query.trim() ? (
          <p className="px-2 py-2 text-xs text-muted-foreground">
            {t('auto.components.sidebar.fork.projectBrowser.noMatches', 'No matching projects')}
          </p>
        ) : null}
      </div>
    </div>
  )
}
