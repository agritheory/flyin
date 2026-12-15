import type { Component, Raw } from 'vue'
import type { UseFlyinReturn } from './composables/useFlyin'

export interface FlyinSlotConfig {
  title: string
  icon?: string
  /** Omitted for launcher slots, which hand off through `launch` instead of rendering. */
  component?: Raw<Component>
  /** Closes the drawer and runs this instead of rendering `component`. */
  launch?: () => void
  /** When false, the slot stays in the header but has no sidebar or dock icon. */
  sidebar?: boolean
  badge?: () => number | Promise<number>
  badgeCount?: number
  keyboard?: boolean
  navbarPosition?: 'left' | 'right'
}

export type FlyinFlowMode = 'launcher' | 'embed' | false

export interface FlowLauncherApi {
  toggle?: () => void
  open?: (options?: { session?: string }) => void
}

export interface FlyinPluginOptions {
  teleportTo?: string
  drawerWidth?: string
  drawerMode?: 'overlay' | 'push'
  clickToDismiss?: boolean
  zIndex?: {
    drawer?: number
  }
  renderNavbar?: boolean
}

export interface FlyinState {
  isOpen: boolean
  activeSlot: string | null
  props: Record<string, unknown>
}

export type FlyinGlobals = UseFlyinReturn & {
  mounted?: boolean
  setSlotContext?: (slotId: string, props: Record<string, unknown>) => void
  getSlotContext?: (slotId: string) => Record<string, unknown>
  clearSlotContext?: (slotId: string) => void
  toggleDrawer?: () => void
}

declare global {
  interface Window {
    flyin?: FlyinGlobals
    frappe?: Record<string, unknown>
    flow?: FlowLauncherApi
  }
}

// Backward-compatible type aliases
export type FlyoutSlotConfig = FlyinSlotConfig
export type FlyoutPluginOptions = FlyinPluginOptions
export type FlyoutState = FlyinState
