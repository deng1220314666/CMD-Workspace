# CMD-Workspace Design System

## Layout

- Minimum window size: 1024×768
- Default sidebar width: 240px
- Sidebar range: 180px–420px
- Terminal tab height: 36px
- Status bar height: 24px
- Preserve pane sizes when switching projects. Check the current layout owner before changing persistence.

## Spacing

Use a 4px base spacing system:

- 4px: small gaps
- 8px: compact padding
- 12px: row padding
- 16px: section spacing
- 24px: major structural spacing

## Radius

- Controls: 4px
- Menus and dialogs: 6px
- Avoid large card radii

## Typography

Use system UI fonts for application chrome.

Use monospace fonts only for terminal content, commands, paths, environment
variables and process identifiers.

Terminal font stack:

`Cascadia Mono, Consolas, monospace`

## Terminal lifecycle

- Keep terminal instances in a stable registry.
- Do not destroy inactive terminal instances.
- Hide inactive terminal containers instead of recreating them.
- Project switching must not terminate PTY processes.
- Layout resizing must call the xterm fit operation.
- UI rerenders must not recreate PTY processes.

## Interaction checks

- Reuse the CSS custom properties in `src/renderer/src/styles.css` and the SVG components in `components/icons.tsx`. Keep compact controls, visible focus and one accent color.
- Check toolbar actions against the selected pane. Closing the conversation drawer should return its width to the terminal and retain markers for reopening.
- Keep translation keys in the existing i18n layer. Check long paths and both English and Chinese accessible labels.

## Project sidebar

Each project should support:

- Project name
- Path tooltip
- Running terminal count
- Active state
- Error state
- Context menu
- Rename
- Remove confirmation

Long project names must truncate safely.

## Terminal tabs

Each terminal tab should display:

- Terminal name
- Shell icon
- Running, exited or error status
- Close action
- Context menu

Closing a terminal with a running foreground process requires confirmation.

## Accessibility

- Icon-only buttons require labels and tooltips.
- Keyboard focus must be visible.
- Menus and dialogs must support keyboard navigation.
- Status must not rely only on color.
