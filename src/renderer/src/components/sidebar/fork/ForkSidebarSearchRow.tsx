import React from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

/** The sidebar body's search field with its trailing actions; Esc clears, then calls onEscape. */
export function ForkSidebarSearchRow({
  value,
  onChange,
  placeholder,
  label = placeholder,
  inputRef,
  onEscape,
  children
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label?: string
  inputRef?: React.Ref<HTMLInputElement>
  onEscape?: () => void
  children?: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="mx-2 mt-1 mb-2 flex shrink-0 items-center gap-1">
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          ref={inputRef}
          value={value}
          placeholder={placeholder}
          aria-label={label}
          density="compact"
          inset="leadingIcon"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || event.nativeEvent.isComposing) {
              return
            }
            if (value) {
              event.preventDefault()
              onChange('')
            } else if (onEscape) {
              event.preventDefault()
              onEscape()
            }
          }}
        />
      </div>
      {children}
    </div>
  )
}
