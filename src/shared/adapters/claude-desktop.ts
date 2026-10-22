/**
 * The Claude Desktop adapter — read-only, and the only adapter with no file.
 *
 * Claude Desktop keeps its shortcuts nowhere a program can write. Its
 * `claude_desktop_config.json` and `config.json` hold MCP servers, preferences
 * and app state, but no keybindings, and the app offers no setting to change
 * one. Every shortcut below is an accelerator in the app's own native menu
 * template, read statically from
 * `/Applications/Claude.app/Contents/Resources/app.asar` for Claude Desktop
 * `3.6556.1` — the View menu's Show/Hide Terminal item is where ⌘J comes from.
 *
 * So the adapter is a table of shipped defaults and nothing else: `parse` finds
 * nothing because there is nothing to parse, and `merge` refuses, because there
 * is nowhere to write. The app's descriptor is `readOnly`, which keeps unikeys
 * from ever reading a config for it or offering to save one — `merge` refusing
 * is a backstop, not the mechanism.
 *
 * The command ids are unikeys' own names for the menu items, not ids Claude
 * Desktop exposes. Nothing outside this file and the catalogue ever sees them.
 */

import type { AppId } from '../apps'
import { chord, formatCanonical, parseCanonical, stroke, type Chord } from '../chord'
import type { Adapter, DefaultsReport, EncodeOutcome, ParsedBinding } from './types'

/**
 * Claude Desktop's menu accelerators, keyed by the menu item. Only items that
 * have an action in the catalogue are listed. Zoom maps to the font-size rows,
 * as it does for the terminals: Claude Desktop has no separate text size.
 */
export const CLAUDE_DESKTOP_DEFAULTS: Readonly<Record<string, Chord>> = {
  // Edit
  'edit.undo': chord(stroke('z', 'cmd')),
  'edit.copy': chord(stroke('c', 'cmd')),
  'edit.paste': chord(stroke('v', 'cmd')),
  'edit.selectAll': chord(stroke('a', 'cmd')),
  // File
  'file.newSession': chord(stroke('n', 'cmd')),
  'file.close': chord(stroke('w', 'cmd')),
  // View
  'view.commandPalette': chord(stroke('k', 'cmd')),
  'view.terminal': chord(stroke('j', 'cmd')),
  'view.zoomIn': chord(stroke('=', 'cmd')),
  'view.zoomOut': chord(stroke('-', 'cmd')),
  'view.actualSize': chord(stroke('0', 'cmd')),
  'view.fullScreen': chord(stroke('f', 'ctrl', 'cmd')),
  // View → Split View
  'splitView.newRight': chord(stroke('\\', 'ctrl', 'cmd')),
  'splitView.newBelow': chord(stroke('-', 'ctrl', 'cmd')),
  'splitView.focusNext': chord(stroke(']', 'ctrl')),
  'splitView.focusPrevious': chord(stroke('[', 'ctrl'))
}

const DEFAULTS_NOTE =
  "Claude Desktop's shortcuts are built into the app, so unikeys shows them but cannot " +
  'change them. Read from Claude Desktop 3.6556.1; a later version may move one.'

function defaults(app: AppId): DefaultsReport {
  if (app !== 'claude-desktop') {
    return {
      availability: 'unavailable',
      note: `The Claude Desktop adapter has no defaults for ${app}.`,
      bindings: []
    }
  }
  const bindings: ParsedBinding[] = Object.entries(CLAUDE_DESKTOP_DEFAULTS).map(([command, c]) => ({
    command,
    chord: c,
    source: 'default'
  }))
  return { availability: 'partial', note: DEFAULTS_NOTE, bindings }
}

// Canonical notation stands in for an app notation that does not exist.
function encodeChord(c: Chord): EncodeOutcome {
  return { ok: true, value: formatCanonical(c) }
}

export const claudeDesktopAdapter: Adapter = {
  format: 'claude-desktop-builtin',
  apps: ['claude-desktop'],
  parse: () => ({ ok: true, bindings: [], problems: [] }),
  merge: () => ({
    ok: false,
    error: "Claude Desktop's shortcuts are built into the app; there is no file to write."
  }),
  encodeChord,
  decodeChord: parseCanonical,
  defaults,
  emptyContents: () => ''
}
