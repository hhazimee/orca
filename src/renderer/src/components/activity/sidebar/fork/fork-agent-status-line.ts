import type { Translate } from '@/i18n/use-translate'
import {
  activityThreadStatusId,
  threadAgentStateLabel
} from '@/components/activity/threads/activity-thread-presentation'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { agentMainAgentVerdict } from '../../../../../../shared/agent-status/lifecycle/agent-main-agent-verdict'
import { isAskUserQuestionTool } from '../../../../../../shared/agent-status/lifecycle/agent-question-answered-intent'
import { agentToolDisplayName } from '../../../../../../shared/agent-status/presentation/agent-tool-preview'
import type { AgentStatusEntry } from '../../../../../../shared/agent-status/contracts/agent-status-types'
import { nativeChatToolCategory } from '../../../../../../shared/native-chat/tools/native-chat-tool-icon'

export type ForkAgentStatusLine = { text: string; needsYou: boolean }

function workingLine(toolName: string | undefined, t: Translate): string {
  const name = toolName?.trim()
  switch (name ? nativeChatToolCategory(name) : null) {
    case 'unknown':
      return t(
        'auto.components.activity.sidebar.fork.status.shell',
        'Working: running a shell command'
      )
    case 'browser':
      return t('auto.components.activity.sidebar.fork.status.browser', 'Working: using the browser')
    case 'read':
      return t('auto.components.activity.sidebar.fork.status.read', 'Working: reading files')
    case 'search':
      return t('auto.components.activity.sidebar.fork.status.search', 'Working: searching files')
    case 'listFiles':
      return t('auto.components.activity.sidebar.fork.status.listFiles', 'Working: listing files')
    case 'fileChange':
      return t('auto.components.activity.sidebar.fork.status.fileChange', 'Working: editing files')
    case 'webSearch':
      return t(
        'auto.components.activity.sidebar.fork.status.webSearch',
        'Working: searching the web'
      )
    case 'subAgentActivity':
      return t(
        'auto.components.activity.sidebar.fork.status.subagent',
        'Working: running a subagent'
      )
    case 'todoList':
      return t('auto.components.activity.sidebar.fork.status.plan', 'Working: updating the plan')
    case 'mcpToolCall':
      return t('auto.components.activity.sidebar.fork.status.mcp', 'Working: using a tool')
    case 'other':
    case null:
      return t('auto.components.activity.ActivityPrototypePage.state.working', 'Working')
  }
}

function waitingLine(entry: AgentStatusEntry | null, t: Translate): string {
  if (
    entry?.interactivePrompt ||
    isAskUserQuestionTool(entry?.toolName) ||
    agentToolDisplayName(entry?.toolName) === 'question'
  ) {
    return t('auto.components.activity.sidebar.fork.status.answer', 'Waiting for your answer')
  }
  return entry?.toolName?.trim()
    ? t('auto.components.activity.sidebar.fork.status.approval', 'Waiting for approval')
    : t('auto.components.activity.sidebar.fork.status.you', 'Waiting for you')
}

/** One plain line from the thread's existing status and tool fields; never the agent's own text. */
export function forkAgentStatusLine(thread: AgentPaneThread, t: Translate): ForkAgentStatusLine {
  const entry = thread.currentAgentEntry ?? thread.paneEntry ?? thread.latestEvent?.entry ?? null
  const status = activityThreadStatusId(thread)
  switch (status) {
    case 'working':
      return { text: workingLine(entry?.toolName, t), needsYou: false }
    case 'waiting':
    case 'blocked':
      return { text: waitingLine(entry, t), needsYou: true }
    case 'permission':
      return {
        text: t('auto.components.activity.sidebar.fork.status.approval', 'Waiting for approval'),
        needsYou: true
      }
    case 'interrupted':
      return {
        text:
          entry && agentMainAgentVerdict(entry) === 'cancellation'
            ? t('auto.components.activity.sidebar.fork.status.stoppedByYou', 'Stopped by you')
            : t('auto.components.activity.sidebar.fork.status.stopped', 'Stopped'),
        needsYou: false
      }
    case 'monitoring':
    case 'failed':
    case 'done':
    case 'idle':
    case 'unconfirmed':
    case 'unverifiable':
      return { text: threadAgentStateLabel(thread, t), needsYou: false }
  }
}
