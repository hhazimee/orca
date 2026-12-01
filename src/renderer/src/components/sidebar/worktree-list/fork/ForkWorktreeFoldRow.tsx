import React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/class-names'
import { useTranslate } from '@/i18n/use-translate'

type ForkWorktreeFoldRowViewProps = {
  count: number
  open: boolean
  indent: number
  onToggle: () => void
}

export const ForkWorktreeFoldRowView = React.memo(function ForkWorktreeFoldRowView({
  count,
  open,
  indent,
  onToggle
}: ForkWorktreeFoldRowViewProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <button
      type="button"
      className="worktree-agent-row-hover flex h-6 w-full min-w-0 items-center gap-1 rounded-sm pr-2 text-left text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      style={{ paddingLeft: indent }}
      aria-expanded={open}
      onClick={onToggle}
    >
      <ChevronDown
        className={cn(
          'size-3 shrink-0 transition-transform motion-reduce:transition-none',
          !open && '-rotate-90'
        )}
      />
      <span className="min-w-0 truncate">
        {t('auto.components.sidebar.ForkWorktreeFoldRow.count', '{{count}} worktrees', {
          count,
          defaultValue_one: '{{count}} worktree'
        })}
      </span>
    </button>
  )
})
