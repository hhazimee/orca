import type { StateCreator } from 'zustand'
import type { AppState } from '../../types'
import type { UISliceCore } from './ui-slice-contract-core'
import type { UISliceContextual } from './ui-slice-contract-contextual'
import type {
  UISlicePersistence,
  UISlicePreferences,
  UISliceSurfaces
} from './ui-slice-contract-preferences'
import type { ForkAgentDashboardSlice } from './fork-agent-dashboard-actions'

export type UISlice = UISliceCore &
  UISliceContextual &
  UISlicePreferences &
  UISliceSurfaces &
  UISlicePersistence &
  ForkAgentDashboardSlice

type UISliceStateCreator = StateCreator<AppState, [], [], UISlice>
export type UISliceSet = Parameters<UISliceStateCreator>[0]
export type UISliceGet = Parameters<UISliceStateCreator>[1]
