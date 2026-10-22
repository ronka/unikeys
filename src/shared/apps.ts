/**
 * The applications unikeys supports, and the config format each one uses.
 *
 * An `AppId` is a column in the table. A `FormatId` is an adapter — Cursor and
 * VSCode share one, which is why the two concepts are separate.
 *
 * Column order follows `APP_IDS`. Keep the `APPS` literal below in the same
 * order: `apps-service.ts` iterates `Object.keys(APPS)` when building statuses,
 * so a literal that disagrees with `APP_IDS` silently reorders the status list
 * against the columns.
 */

export const APP_IDS = [
  'vscode',
  'cursor',
  'kiro',
  'antigravity',
  'zed',
  'webstorm',
  'intellij',
  'pycharm',
  'codex',
  'claude-code',
  'claude-desktop',
  'ghostty',
  'cmux',
  'iterm2',
  'warp',
  'obsidian'
] as const

export type AppId = (typeof APP_IDS)[number]

/**
 * What kind of app this is, for grouping on the Apps page. The order here is
 * the order the groups appear in, chosen to run with `APP_IDS` rather than
 * against it — nothing enforces that, so a reordering of one wants a look at
 * the other.
 */
export const CATEGORY_IDS = ['ide', 'agent', 'terminal', 'notes'] as const

export type CategoryId = (typeof CATEGORY_IDS)[number]

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  ide: 'Editors',
  agent: 'Agents',
  terminal: 'Terminals',
  notes: 'Notes'
}

export type FormatId =
  | 'vscode-keybindings'
  | 'jetbrains-keymap'
  | 'zed-keymap'
  | 'codex-keybindings'
  | 'claude-code-keybindings'
  | 'claude-desktop-builtin'
  | 'ghostty-config'
  | 'cmux-config'
  | 'iterm2-dynamic-profile'
  | 'warp-keybindings'
  | 'obsidian-hotkeys'

export interface AppDescriptor {
  id: AppId
  /** Human-readable name, used in column headers and error messages. */
  name: string
  /** Which adapter parses and merges this app's config. */
  format: FormatId
  /**
   * Which group the app appears under on the Apps page. It lives on the
   * descriptor rather than in a list beside the page so that the exhaustive
   * `Record<AppId, AppDescriptor>` below forces a category onto app number
   * seven instead of quietly leaving it out of every group.
   */
  category: CategoryId
  /**
   * Standard macOS config locations, most likely first. Paths are relative to
   * the user's home directory. Resolution happens in the main process; nothing
   * here touches the filesystem.
   *
   * Empty for an app whose config has no standard location at all — Obsidian
   * keeps its hotkeys inside whichever vault is open, so unikeys cannot guess
   * a path and the user has to point at one.
   */
  configPaths: string[]
  /**
   * The directory a sandboxed build asks the user to grant, relative to home.
   *
   * Not derivable from `configPaths`, which is why it is stored rather than
   * computed. Two reasons it differs from the config's parent directory:
   *
   * 1. JetBrains needs the **parent** of the versioned directory, because
   *    expanding `WebStorm*` means listing `.../JetBrains/`, and listing a
   *    directory needs that directory granted — not its children.
   * 2. Grants are always directories, never files, because `writeAtomic`
   *    creates a temp file *beside* its target before renaming.
   *
   * `null` for an app whose config has no standard location at all: there is
   * nothing to open the picker at, and the user is choosing a vault anyway.
   */
  grantPath: string | null
  /**
   * Standard macOS install locations used for detection. A leading `~` is
   * expanded by the caller. `~/Applications` matters because JetBrains Toolbox
   * installs there by default, and a Toolbox user is the likeliest WebStorm
   * user of all.
   *
   * Under App Sandbox only the `/Applications` entries can be checked: the
   * sandbox profile allows reading `/Applications` outright but denies
   * `~/Applications` along with the rest of the home directory. See
   * `isConfigurable` for what stands in for the missing signal — `isInstalled`
   * itself stays a plain bundle scan, because `loadStore` seeds a new store
   * from it before there is any config to substitute.
   */
  installPaths: string[]
  /** What the user must do for a written config to take effect. */
  reloadHint: string
  /**
   * True for an app whose shortcuts unikeys can show but never change, because
   * the app keeps them nowhere a program can write. Claude Desktop is the only
   * one: its shortcuts are compiled into its menu template. Such an app has no
   * config to read, grant or create — its column is its shipped defaults, its
   * cells cannot be edited, and Match and copy never write to it.
   */
  readOnly?: true
}

export const APPS: Record<AppId, AppDescriptor> = {
  vscode: {
    id: 'vscode',
    name: 'VSCode',
    format: 'vscode-keybindings',
    category: 'ide',
    configPaths: ['Library/Application Support/Code/User/keybindings.json'],
    grantPath: 'Library/Application Support/Code/User',
    installPaths: ['/Applications/Visual Studio Code.app', '~/Applications/Visual Studio Code.app'],
    reloadHint: 'VSCode picks up keybindings.json automatically; no restart needed.'
  },
  cursor: {
    id: 'cursor',
    name: 'Cursor',
    format: 'vscode-keybindings',
    category: 'ide',
    configPaths: ['Library/Application Support/Cursor/User/keybindings.json'],
    grantPath: 'Library/Application Support/Cursor/User',
    installPaths: ['/Applications/Cursor.app', '~/Applications/Cursor.app'],
    reloadHint: 'Cursor picks up keybindings.json automatically; no restart needed.'
  },
  kiro: {
    id: 'kiro',
    name: 'Kiro',
    format: 'vscode-keybindings',
    category: 'ide',
    configPaths: ['Library/Application Support/Kiro/User/keybindings.json'],
    grantPath: 'Library/Application Support/Kiro/User',
    installPaths: ['/Applications/Kiro.app', '~/Applications/Kiro.app'],
    reloadHint: 'Kiro picks up keybindings.json automatically; no restart needed.'
  },
  antigravity: {
    id: 'antigravity',
    name: 'Antigravity',
    format: 'vscode-keybindings',
    category: 'ide',
    configPaths: ['Library/Application Support/Antigravity/User/keybindings.json'],
    grantPath: 'Library/Application Support/Antigravity/User',
    installPaths: ['/Applications/Antigravity.app', '~/Applications/Antigravity.app'],
    reloadHint: 'Antigravity picks up keybindings.json automatically; no restart needed.'
  },
  zed: {
    id: 'zed',
    name: 'Zed',
    format: 'zed-keymap',
    category: 'ide',
    configPaths: ['.config/zed/keymap.json'],
    grantPath: '.config/zed',
    installPaths: ['/Applications/Zed.app', '~/Applications/Zed.app'],
    reloadHint: 'Zed reloads keymap.json as soon as it is saved; no restart needed.'
  },
  webstorm: {
    id: 'webstorm',
    name: 'WebStorm',
    format: 'jetbrains-keymap',
    category: 'ide',
    // The version segment is a glob resolved by the main process, since
    // JetBrains nests keymaps under a versioned support directory.
    configPaths: ['Library/Application Support/JetBrains/WebStorm*/keymaps'],
    grantPath: 'Library/Application Support/JetBrains',
    installPaths: [
      '/Applications/WebStorm.app',
      '~/Applications/WebStorm.app',
      '~/Applications/JetBrains Toolbox/WebStorm.app'
    ],
    reloadHint: 'WebStorm must be restarted before keymap changes take effect.'
  },
  intellij: {
    id: 'intellij',
    name: 'IntelliJ IDEA',
    format: 'jetbrains-keymap',
    category: 'ide',
    // Ultimate first, then Community: `configPaths` is tried in order, and a
    // machine with both should get the edition the user is more likely running.
    configPaths: [
      'Library/Application Support/JetBrains/IntelliJIdea*/keymaps',
      'Library/Application Support/JetBrains/IdeaIC*/keymaps'
    ],
    grantPath: 'Library/Application Support/JetBrains',
    installPaths: [
      '/Applications/IntelliJ IDEA.app',
      '~/Applications/IntelliJ IDEA.app',
      '~/Applications/JetBrains Toolbox/IntelliJ IDEA.app',
      '/Applications/IntelliJ IDEA Community Edition.app',
      '~/Applications/IntelliJ IDEA Community Edition.app',
      '~/Applications/JetBrains Toolbox/IntelliJ IDEA Community Edition.app'
    ],
    reloadHint: 'IntelliJ IDEA must be restarted before keymap changes take effect.'
  },
  pycharm: {
    id: 'pycharm',
    name: 'PyCharm',
    format: 'jetbrains-keymap',
    category: 'ide',
    configPaths: [
      'Library/Application Support/JetBrains/PyCharm*/keymaps',
      'Library/Application Support/JetBrains/PyCharmCE*/keymaps'
    ],
    grantPath: 'Library/Application Support/JetBrains',
    installPaths: [
      '/Applications/PyCharm.app',
      '~/Applications/PyCharm.app',
      '~/Applications/JetBrains Toolbox/PyCharm.app',
      '/Applications/PyCharm CE.app',
      '~/Applications/PyCharm CE.app',
      '~/Applications/JetBrains Toolbox/PyCharm CE.app'
    ],
    reloadHint: 'PyCharm must be restarted before keymap changes take effect.'
  },
  codex: {
    id: 'codex',
    // Codex and ChatGPT are one desktop app now, ChatGPT.app, so the column
    // carries the name users see. The id stays `codex`: stores, history and
    // sync all key cells by it, and the keybindings file is still Codex's.
    name: 'ChatGPT',
    format: 'codex-keybindings',
    category: 'agent',
    configPaths: ['.codex/keybindings.json'],
    grantPath: '.codex',
    // Codex.app was folded into ChatGPT.app; the legacy paths stay so a machine
    // still running a standalone Codex.app is detected too.
    installPaths: [
      '/Applications/ChatGPT.app',
      '~/Applications/ChatGPT.app',
      '/Applications/Codex.app',
      '~/Applications/Codex.app'
    ],
    // Static analysis of the installed bundle could not establish whether an
    // external edit to keybindings.json needs a full app restart to refresh
    // native menu accelerators, so this stays conservative until confirmed —
    // see src/shared/adapters/__fixtures__/codex/README.md.
    reloadHint: 'Restart ChatGPT for a change to keybindings.json to take effect.'
  },
  'claude-code': {
    id: 'claude-code',
    name: 'Claude Code',
    format: 'claude-code-keybindings',
    category: 'agent',
    configPaths: ['.claude/keybindings.json'],
    grantPath: '.claude',
    // `installPaths` only calls `existsSync`, so these are installation
    // evidence paths, not bundles — Claude Code is a terminal binary, not a
    // macOS app bundle. `~/.claude` covers version managers and nonstandard
    // executable installs once Claude Code has initialized its user config.
    // Deliberately excludes `/Applications/Claude.app`: Desktop alone does not
    // make the terminal's keybindings apply to Desktop. Desktop has its own,
    // read-only column below.
    installPaths: [
      '/opt/homebrew/bin/claude',
      '/usr/local/bin/claude',
      '~/.local/bin/claude',
      '~/.claude'
    ],
    reloadHint: 'Claude Code picks up keybindings.json automatically; no restart needed.'
  },
  'claude-desktop': {
    id: 'claude-desktop',
    name: 'Claude Desktop',
    format: 'claude-desktop-builtin',
    category: 'agent',
    // No file holds Claude Desktop's shortcuts: they are accelerators in the
    // app's own menu template. So there is nothing to look in, grant or create.
    configPaths: [],
    grantPath: null,
    installPaths: ['/Applications/Claude.app', '~/Applications/Claude.app'],
    reloadHint: "Claude Desktop's shortcuts are built into the app and cannot be changed.",
    readOnly: true
  },
  ghostty: {
    id: 'ghostty',
    name: 'Ghostty',
    format: 'ghostty-config',
    category: 'terminal',
    configPaths: [
      'Library/Application Support/com.mitchellh.ghostty/config',
      '.config/ghostty/config'
    ],
    grantPath: 'Library/Application Support/com.mitchellh.ghostty',
    installPaths: ['/Applications/Ghostty.app', '~/Applications/Ghostty.app'],
    reloadHint: 'Reload Ghostty config with ⌘⇧, or restart Ghostty.'
  },
  cmux: {
    id: 'cmux',
    name: 'cmux',
    format: 'cmux-config',
    category: 'terminal',
    // cmux writes this template itself on first launch, so the file usually
    // already exists — as one object of `$schema` and `schemaVersion` with
    // every setting commented out.
    configPaths: ['.config/cmux/cmux.json'],
    grantPath: '.config/cmux',
    installPaths: ['/Applications/cmux.app', '~/Applications/cmux.app'],
    reloadHint: 'Reload cmux config with ⌘⇧, or restart cmux.'
  },
  iterm2: {
    id: 'iterm2',
    name: 'iTerm2',
    format: 'iterm2-dynamic-profile',
    category: 'terminal',
    // Not iTerm2's real preferences: those are a binary plist, and iTerm2
    // overwrites them from memory when it quits. This is a Dynamic Profile —
    // a JSON file unikeys owns outright, which iTerm2 watches and reloads live.
    configPaths: ['Library/Application Support/iTerm2/DynamicProfiles/unikeys.json'],
    // The bundle is called iTerm.app, not iTerm2.app.
    grantPath: 'Library/Application Support/iTerm2/DynamicProfiles',
    installPaths: ['/Applications/iTerm.app', '~/Applications/iTerm.app'],
    // A Dynamic Profile is a new profile, not an edit to the user's, and iTerm2
    // gives it no way to declare itself the default — so unlike every other app
    // here, one manual step stands between a successful write and any effect.
    reloadHint:
      'iTerm2 reloads this file immediately, but the bindings only apply to its "unikeys" ' +
      'profile. Once, in iTerm2: Settings → Profiles → unikeys → Other Actions → Set as Default.'
  },
  warp: {
    id: 'warp',
    name: 'Warp',
    format: 'warp-keybindings',
    category: 'terminal',
    configPaths: ['.warp/keybindings.yaml'],
    grantPath: '.warp',
    installPaths: ['/Applications/Warp.app', '~/Applications/Warp.app'],
    reloadHint: 'Warp applies keybindings.yaml when it next launches; restart Warp.'
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian',
    format: 'obsidian-hotkeys',
    category: 'notes',
    // Obsidian keeps hotkeys inside the vault, at `<vault>/.obsidian/hotkeys.json`,
    // and there is no vault-independent location — so there is nothing to look
    // in and the user has to name a path. See the `config-path-required` health.
    configPaths: [],
    grantPath: null,
    installPaths: ['/Applications/Obsidian.app', '~/Applications/Obsidian.app'],
    reloadHint: 'Obsidian applies hotkeys.json after the app or the vault is reloaded.'
  }
}

export function appName(id: AppId): string {
  return APPS[id].name
}

/** Whether unikeys may change this app's shortcuts. See `readOnly`. */
export function isWritable(id: AppId): boolean {
  return APPS[id].readOnly !== true
}

export function isAppId(value: unknown): value is AppId {
  return typeof value === 'string' && (APP_IDS as readonly string[]).includes(value)
}
