// Fork patch: opt-in switch for non-git folder candidates in the nested import review.
import { useId } from 'react'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { useTranslate } from '@/i18n/use-translate'
import type { NestedRepoScanResult } from '../../../../../../shared/project/groups/project-group-types'
import {
  getForkFolderCandidateCount,
  setForkIncludeFolderCandidates,
  useForkIncludeFolderCandidates
} from './fork-folder-candidates'

export function ForkIncludeFoldersSwitch({
  scan,
  disabled
}: {
  scan: NestedRepoScanResult
  disabled: boolean
}): React.JSX.Element | null {
  const t = useTranslate()
  const switchId = useId()
  const includeFolders = useForkIncludeFolderCandidates()
  if (getForkFolderCandidateCount(scan) === 0) {
    return null
  }
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Switch
        id={switchId}
        size="compact"
        checked={includeFolders}
        disabled={disabled}
        onCheckedChange={setForkIncludeFolderCandidates}
      />
      <Label htmlFor={switchId} variant="control">
        {t(
          'auto.components.sidebar.fork.nestedImport.includeFolders',
          'Include folders without git'
        )}
      </Label>
    </div>
  )
}
