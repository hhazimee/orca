import type { ForkAgentSectionId } from './fork-agent-sections'

type ForkToneSection = Exclude<ForkAgentSectionId, 'archived'>

// Orange for Needs you, green for Running, gray for everything else.
export function forkSectionDotClass(id: ForkToneSection): string {
  switch (id) {
    case 'needs':
      return 'bg-agent-question'
    case 'running':
      return 'bg-status-success'
    case 'done':
      return 'bg-muted-foreground/50'
  }
}

export function forkSectionTextClass(id: ForkToneSection): string {
  switch (id) {
    case 'needs':
      return 'text-agent-question-text'
    case 'running':
      return 'text-status-success'
    case 'done':
      return 'text-muted-foreground'
  }
}

export function forkSectionBorderClass(id: ForkToneSection): string {
  switch (id) {
    case 'needs':
      return 'border-agent-question/40'
    case 'running':
      return 'border-status-success-border'
    case 'done':
      return 'border-border'
  }
}
