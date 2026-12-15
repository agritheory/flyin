# @agritheory/flyin

Pluggable flyin drawer for Frappe desk applications.

Apps declare flyin slots in `hooks.py`. The **build host** (highest `idx` among apps with a `flyin` hook) produces a single `flyin.desk.bundle.js` that registers all slot components. Form attachment preview belongs to Frappe.

## Installation

Install a git tag. Version-15 apps pin `v15.*`. Version-16 apps will pin `v16.*` once that tag exists.

```bash
yarn add git+https://github.com/agritheory/flyin.git#v15.2.6
```

That install includes the desk build toolchain (Vite 8 and `@vitejs/plugin-vue`). The host app supplies Vue. Do not add a second Vite install inside `node_modules/@agritheory/flyin`.

## Declare slots (any participating app)

```python
# autoreader/hooks.py
flyin = {
    "slots": {
        "autoreader-exceptions": {
            "title": "Exception Queue",
            "icon": "mail-warning",
            "component": "./autoreader/public/js/flyout/ExceptionQueue.vue",
        },
    },
}
```

Slot components own their own data fetching and API calls (`frappe.xcall`, `frappe.db`, etc.).

## Build host setup

Only the build host includes the desk bundle. Add to the host app's `hooks.py`:

```python
app_include_js = ["flyin.desk.bundle.js"]
```

Add to the host app's `package.json`:

```json
{
  "scripts": {
    "build:flyin": "flyin-build"
  },
  "dependencies": {
    "@agritheory/flyin": "^16.0.0",
    "vue": "^3.4.0"
  }
}
```

Run the desk build from any flyin app — only the host executes:

```bash
yarn build:flyin
```

### Build host selection

1. If exactly one app sets `flyin_build_host = True` in `hooks.py`, that app is the host.
2. Otherwise, the app with the highest `idx` in `sites/apps.json` among apps with a `flyin` hook.

## Slot component example

```vue
<!-- autoreader/public/js/flyout/ExceptionQueue.vue -->
<template>
  <div class="exception-queue">
    <div v-for="item in items" :key="item.name" @click="select(item)">
      {{ item.reference_name }}
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const items = ref([])

onMounted(async () => {
  items.value = await frappe.db.get_list('ToDo', { /* filters */ })
})

async function select(item) {
  frappe.set_route('Form', 'Communication', item.reference_name)
}
</script>
```

Attachments on the open form preview in Frappe's sidebar pane. Flyin does not ship a preview API. Open the document, or open the file URL, when the file is not an attachment on the current form.

## API

The desk bundle exposes a global singleton at `window.flyin` with the same methods as `useFlyin()`, and `window.flyin.mounted` once initialized. The trigger sits in the sidebar standard-items band, immediately before notifications. When a pinned dock owns those controls, the trigger moves to the dock tray beside the bell.

```javascript
window.flyin.open('autoreader-exceptions')
```

### `useFlyin()`

```typescript
import { useFlyin } from '@agritheory/flyin'

const flyin = useFlyin()
flyin.open('autoreader-exceptions')
flyin.close()
flyin.toggle('autoreader-exceptions')
flyin.setClickToDismiss(true)
```

When click-to-dismiss is enabled, clicking outside the open drawer closes it. Clicks inside the drawer and on the sidebar or dock flyin trigger are ignored so toggling does not immediately re-close.

```javascript
window.flyin.setClickToDismiss(true)
window.flyin.clickToDismiss.value // boolean
```

Build hosts can set the default in `hooks.py`:

```python
flyin = {
    "slots": { ... },
    "click_to_dismiss": True,
}
```

Slots are registered at build time from all apps' `hooks.py` configs.

### Multi-slot header and keyboard shortcut

When two or more slots are registered, the drawer header shows icon tabs instead of a title. Click a tab to switch slots without closing the drawer.

Press **Ctrl+I** anywhere on desk (except when typing in a field or in page rich text) to toggle the drawer. On macOS the navbar tooltip and `<FlyinToggleShortcutHint>` use **⌘+I**. Page rich text keeps the chord for italics. The build host can set another chord when a bench should leave Flow's Ctrl+I alone.

Slot titles, the navbar title, and the close button are translation msgids. Flyin passes them through `window.__` or `frappe.__` when it paints the header and the sidebar or dock tooltip. Keep the English string in `hooks.py` (for example `"Pending Approvals"`, `"AutoReader"`).

```typescript
import {
  DEFAULT_TOGGLE_SHORTCUT,
  FlyinToggleShortcutHint,
  formatShortcutForDisplay,
  shortcutHintParts,
} from '@agritheory/flyin'

formatShortcutForDisplay() // "Ctrl+I", or "⌘+I" on macOS
shortcutHintParts(DEFAULT_TOGGLE_SHORTCUT, { mac: false })
```

```vue
<FlyinToggleShortcutHint :label="__('Toggle drawer:')" />
```

When opening via shortcut, flyin restores the last-used slot, or the first slot with a badge count, or the first registered slot. Launcher slots such as Flow are skipped, so Ctrl+I never opens Flow on its own.

With the drawer open and two or more slots registered, use **Ctrl+Shift+]** and **Ctrl+Shift+[** to move to the next or previous slot tab. The cycle includes Flow: landing on it closes the drawer and opens Flow.

The build host can override the toggle chord in `hooks.py`:

```python
flyin = {
    "toggle_shortcut": "ctrl+j",
    "slots": { ... },
}
```

### Flow

On a desk where Flow is offered, flyin adds a **Flow** tab to the drawer header. With `"flow": "embed"` that tab renders Flow's chat inside the drawer, and the header switches to it the same way it switches other slots. With `"flow": "launcher"` (the default) the tab closes the drawer and opens Flow's own panel. App slots (Approvals, AutoReader, and the rest) get their own sidebar and dock icons directly under Flow's icon, each with that slot's badge. Clicking one toggles that slot. If Flow's icon is not on the page, flyin keeps a single combined trigger before Notifications.

Flow's own sidebar row still shows Frappe's "Ctrl I" hint. That label is Frappe's markup; the chord toggles the flyin drawer.

```python
flyin = {
    # "launcher" (default), "embed", or False to hide the Flow tab
    "flow": "launcher",
    "slots": { ... },
}
```

`"flow": "embed"` mounts Flow's chat inside the drawer when `frappe.ui.mount_island` and the `frappe.flow.chat` island are both available. Otherwise it stays a launcher tab. While the embed is active, `window.flow.toggle()`, `window.flow.open({ session })`, and clicks on `[data-flow-toggle]` open the drawer on the Flow tab. The chat keeps the conversation path in `localStorage.flow_launcher`.

#### Flow contract

Flyin uses only Flow's public surface:

| Surface | Use |
| --- | --- |
| `window.flow.toggle()` / `window.flow.open({ session })` | Launcher tab, and the embed takeover |
| `[data-flow-toggle]` | Embed click takeover |
| `html[data-flow-docked]`, `--flow-dock-width` | Sit the drawer beside Flow's panel |
| `frappe.ui.mount_island("frappe.flow.chat", el, props)` | Embed only |
| `frappe.flow.can_offer()` | Whether to offer the Flow tab |
| `frappe.boot.ui_islands` | Whether the chat island is on this site |

The island props `panel`, `path`, `asked`, `onClose`, and `onNavigate` match Flow's launcher today. They are the unstable part of this contract: if an embed mount fails, flyin drops back to the launcher tab.

Manual check on a bench, after `yarn build` and `bench build`:

- Slot icons sit under Flow in the sidebar and in a pinned dock.
- With `"flow": "launcher"`, the Flow tab opens Flow's panel beside the drawer.
- Ctrl+I opens the flyin drawer and does not also open Flow's panel.
- Ctrl+Shift+] cycles onto the Flow tab.
- With `"flow": "embed"`, the Flow tab shows the chat inside the drawer, and Flow's own panel stays closed.

### Slot context (form-bound consumers)

```javascript
// Set default props merged on open/toggle for a slot
window.flyin.setSlotContext('shipping-wizard', {
  doctype: frm.doc.doctype,
  docname: frm.doc.name,
})
```

Slot components receive merged context + explicit `open()` props as Vue component props.

### Programmatic registration

```typescript
import { markRaw } from 'vue'
import { useFlyin } from '@agritheory/flyin'
import MyQueue from './flyout/MyQueue.vue'

useFlyin().register('my-slot', {
  title: 'My Queue',
  icon: 'clipboard',
  component: markRaw(MyQueue),
  badge: async () => frappe.xcall('myapp.api.get_count'),
})
```

## Vite plugin

```typescript
import { flyinDeskPlugin, getBuildHostApp } from '@agritheory/flyin/plugins'

console.log('Build host:', getBuildHostApp())
```

## CSS

```css
@import '@agritheory/flyin/styles.css';
```

## Publishing

Node 20 is not supported. The package requires Node 22 or newer. Version-15 benches run Node 22. Version-16 benches run Node 24. CI on `version-16` runs typecheck, tests, and build on both Node 22 and Node 24. `v16` does not run CI. The release job for `version-16` publishes on Node 24. `version-15` keeps its own workflow and publishes on Node 22.

`version-15` is still the default branch. `v16` is the line under test: a push there does not run CI and does not cut a release. Rename or push `version-16` when that line should publish. A push to `version-15` looks up `v15.*` and cuts the next 15.x tag. A push to `version-16` looks up `v16.*` only. The first of those, with no `v16.*` tag yet, uses `package.json` `16.0.0`. Neither line reads the other major's tags.

Consumers install from git tags (`git+https://github.com/agritheory/flyin.git#v15.2.5`). The release job creates that tag through a GitHub Release. It does not publish to the npm registry.

### Publish a specific version

Push a full semver tag when you want a version other than the next patch, such as `v16.1.0`.

```bash
git tag v16.1.0
git push origin v16.1.0
```

To republish an existing version after a workflow change, run **Release** from the Actions tab and pass the version (for example `16.0.0`).

**Local publish** (optional):

```bash
yarn install && yarn typecheck && yarn test --run && yarn build
NODE_AUTH_TOKEN=ghp_your_pat yarn publish --non-interactive --access public
```

### Consumer dependency

Pin the git tag the app should build against:

```json
{
  "dependencies": {
    "@agritheory/flyin": "git+https://github.com/agritheory/flyin.git#v15.2.6"
  }
}
```

`v15.*` stays on the `version-15` line. `v16.*` does not exist until a `version-16` push cuts `v16.0.0`.

For a bench test of this checkout before that tag exists:

```json
"@agritheory/flyin": "file:../../../flyin/flyin"
```

## License

MIT
