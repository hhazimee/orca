import * as z from 'zod'
import { lazyZodSchema } from '../../schema/lazy-zod-schema'

export { forkAgentsViewStateSchema } from '../../orca-profiles/fork-agents-view-state'

/** Fork-only top-level views a client may send as activeView. */
export const ForkTopLevelViewSchema = lazyZodSchema(() => z.enum(['agent-dashboard']))
