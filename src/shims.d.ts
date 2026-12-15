declare module 'virtual:flyin-register' {
  export function registerFlyinSlots(): void
}

declare module 'virtual:flyin-desk-options' {
  export const flyinDeskOptions: {
    drawerMode: 'overlay' | 'push'
    clickToDismiss: boolean
    navbarIcon?: string
    navbarTitle?: string
    toggleShortcut?: string
    flow?: 'launcher' | 'embed' | false
  }
}
