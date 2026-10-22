# unikeys

One table for every keybinding across VSCode, Cursor, Kiro, Antigravity, Zed, WebStorm,
IntelliJ IDEA, PyCharm, ChatGPT, Claude Code, Claude Desktop, Ghostty, cmux, iTerm2, Warp and
Obsidian.

The **Agents** group is **ChatGPT** (the desktop app Codex has been consolidated into,
which still keeps its shortcuts in Codex's `~/.codex/keybindings.json` — a relocated
`$CODEX_HOME` is reached by naming the file in Apps) and **Claude Code**, the standalone terminal interface
(`~/.claude/keybindings.json`, [officially documented](https://code.claude.com/docs/en/keybindings)),
plus a **read-only** Claude Desktop column. Claude Desktop keeps its shortcuts in its own
menu template rather than in any file, so unikeys shows them, read from a pinned app
version, but cannot change them. See
[`src/shared/adapters/__fixtures__/codex/README.md`](./src/shared/adapters/__fixtures__/codex/README.md)
and [`.../claude-code/README.md`](./src/shared/adapters/__fixtures__/claude-code/README.md)
for exactly what each contract promises and how it was verified.

Each **row** is an action. Each **column** is an app. Each **cell** is the chord that
action is bound to in that app. Edit any cell, or press **Match** to give every app
that supports the action the same chord. Matching happens once, like the column-wide
copy in each app's header — a later edit to one cell changes that cell alone, and
pressing Match again settles the row afresh.

Saving writes into each app's real config file, surgically — only the actions
unikeys manages are touched, everything else is left exactly as it was, and each
file is backed up before its first write in a session.

macOS only. Distributed as a signed, notarized universal DMG — see
[RELEASE.md](./RELEASE.md) for how releases are built, and
[MAC-APP-STORE.md](./MAC-APP-STORE.md) for why it is not on the Mac App Store.

## Architecture

The layering exists to make the risky parts testable without mocking anything.

| Layer                 | Where                   | Rule                                                         |
| --------------------- | ----------------------- | ------------------------------------------------------------ |
| Canonical chord model | `src/shared/chord.ts`   | One internal representation; app notation never leaks out    |
| Adapters              | `src/shared/adapters/`  | Pure `string → string`. No filesystem, no Electron           |
| Action catalogue      | `src/shared/catalogue/` | Shipped data, validated at startup                           |
| Table reducer         | `src/shared/table/`     | Pure. Which cells a match writes lives here and nowhere else |
| File + write pipeline | `src/main/`             | The only code that touches `fs`                              |
| UI                    | `src/renderer/src/`     | Pure UI behind a typed IPC surface                           |

Two consequences worth knowing:

- **Adapters are defined over strings, not files.** `parse(contents) → Binding[]` and
  `merge(contents, managed) → contents`. Every format risk is therefore testable with
  fixture strings and no mocking.
- **`merge` is textual and position-based**, not parse-and-reserialise. That is what
  lets unchanged content round-trip byte-identically and preserves comments, ordering
  and formatting.

## Commands

```bash
npm install
npm run dev         # run the app as the App Store build behaves: sandboxed, folders granted
npm run dev:dmg     # run the app as the dmg build behaves: no sandbox, no grants
npm run dev:apps    # run against dev-home/, which has all sixteen apps installed
npm test            # vitest, the pure modules
npm run typecheck   # main, renderer and tests
npm run lint
npm run build:mac   # the signed, notarized dmg
npm run build:mas   # the Mac App Store .pkg — needs the certificates, see plans/mac-app-store.md
```

`npm run dev` sets `UNIKEYS_SIMULATE_SANDBOX=1`. The App Store build is the target, so
the default run matches it: unikeys asks you to grant each app's config folder before it
reads anything. The switch simulates unikeys' side of the sandbox — the states, the
prompts and the refusals — and cannot simulate macOS's side, because there is no real
sandbox in a development run. It is ignored in any packaged build.

## Running against apps you do not have installed

`npm run dev:apps` runs unikeys against [`dev-home/`](./dev-home/README.md) — a
checked-in stand-in home directory holding every supported app's config at the
exact path unikeys looks for it, plus a stand-in `.app` bundle so detection finds
it. Sixteen populated columns, deliberately disagreeing with each other, on a
machine with none of the apps on it.

It works by substituting one function. `realHome()` is where every standard
config path and every `~/Applications` check is built from, so `UNIKEYS_DEV_HOME`
redirects all of them at once; `UNIKEYS_DEV_USER_DATA` gives the run its own
store, which is correctness rather than tidiness — sharing the real store would
either scribble sixteen apps' worth of imported chords into it or present an
empty table. Both are inert in a packaged build.

The run works on a copy, so saving does not dirty the repo, and
`src/main/dev-home.test.ts` walks the tree through the real `readConfig` so a
mistyped path fails the suite instead of showing up as an empty column.

## Outstanding: most fixtures are authored, not captured

This repo was developed on Linux with none of the editor apps installed. The test
fixtures in `src/shared/adapters/__fixtures__/` and each adapter's shipped-defaults
table were **authored from the documented formats rather than captured from a real
Mac**. Each fixture directory has a `README.md` saying so.

**A few exceptions so far.** iTerm2's fixtures, action table and key encoding were
captured from a real iTerm2 3.6.11 — the action integers cross-checked against the
bindings shipped inside the app bundle, the key encoding and menu-item parameter settled
by driving the running app, and `captured-3.6.11.json` confirmed line by line to behave
as intended in a live session. See `__fixtures__/iterm2/README.md`. And
`__fixtures__/vscode/captured-antigravity.json` is a real `keybindings.json` taken from
Antigravity 1.16.5 — one file, so the VSCode directory is still mostly authored; its
own README says which is which.

Codex and Claude Code sit between the two: neither has a GUI-captured fixture (Codex's
Settings UI is a native Electron app nothing here can drive; Claude Code's `/keybindings`
requires an interactive terminal session), but neither is a blind guess either. Codex's
schema, command ids, defaults and legacy migration map were confirmed by statically
reading the installed ChatGPT.app bundle (`26.820.60940`, re-verified against
`26.1007.30912` after the consolidation), cross-checked against OpenAI's
public Commands reference. Claude Code's is Anthropic's own documented, versioned
contract, and the specific behaviors the plan flagged as unclear from docs alone —
duplicate context blocks merging with a warning (last one wins), a clean file loading
with zero warnings, and the exact reserved-shortcut error text — were confirmed against
a real, running `claude --version 2.1.246` and then reverted, leaving the machine exactly
as found. See `__fixtures__/codex/README.md` and `__fixtures__/claude-code/README.md`.

Zed, Warp and Obsidian are not installed here either, so their adapters' fixtures,
default tables and catalogue mappings were authored from the documented formats. Each
directory's README names the specific claims worth checking first against a real
install.

The value of the adapter seam is entirely in matching reality, so before trusting
unikeys with a real config, replace the remaining fixtures with genuine captures from a
Mac and re-run `npm test`. Tickets 03 and 04 ask for exactly this.

Shipped defaults are a related gap: VSCode compiles its defaults into the application
and JetBrains ships them inside the app bundle, so both adapters carry a hand-authored
curated subset and report `availability: 'partial'`. Cells with no sourced default
start empty rather than wrong, and the limitation is surfaced in the Apps panel.

## Not in the MVP

Conflict detection, drift detection and re-import, user-defined actions, profiles,
two-way sync, non-macOS platforms, apps beyond the sixteen, changing Claude Desktop's
built-in shortcuts, and auto-reloading the target apps after a write. See
`.scratch/unikeys-mvp/spec.md`.
