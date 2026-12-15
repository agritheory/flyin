// Components
export { Flyout, FlyoutHeader, FlyoutFooter, FlyinToggleShortcutHint } from './components'

// Composables
export { useFlyin, useFlyout } from './composables'
export type { UseFlyinReturn, UseFlyoutReturn } from './composables'

// Plugins
export {
  FlyinPlugin,
  FlyoutPlugin,
  updateBadgeCount,
  renderNavbarBadges,
  getDeskIconSvg,
  getDeskNavbarNav,
  FLYIN_SHORTCUT_LABEL,
} from './plugin'

export {
  DEFAULT_TOGGLE_SHORTCUT,
  formatShortcutForDisplay,
  isMacPlatform,
  shortcutHintParts,
} from './desk/keyboard-shortcuts'
export type { ShortcutHintOptions } from './desk/keyboard-shortcuts'

// Types
export type {
  FlyinSlotConfig,
  FlyinPluginOptions,
  FlyinState,
  FlyoutSlotConfig,
  FlyoutPluginOptions,
  FlyoutState,
  FlyinGlobals,
  FlyinFlowMode,
  FlowLauncherApi,
} from './types'

// Styles (import separately: import '@agritheory/flyin/styles.css')
