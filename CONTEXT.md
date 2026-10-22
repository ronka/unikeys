# unikeys

One table for every keybinding across sixteen macOS apps. unikeys holds its own record of
what each action should be bound to in each app, and writes that record into those apps'
real config files — every app but Claude Desktop, whose column is read-only.

### Support boundary: Claude Code and Claude Desktop are two columns

The **Agents** category (see [[app]]) holds three columns: **ChatGPT**, the desktop app
Codex has been consolidated into (`$CODEX_HOME/keybindings.json`, a private and
undocumented format verified against a pinned ChatGPT version — its app id stays
`codex`); **Claude Code**, the
standalone terminal interface (`~/.claude/keybindings.json`, Anthropic's officially
documented contract); and **Claude Desktop**, the desktop app. "Claude Code" always means
the terminal program, and its keybindings file does not apply to Claude Desktop.

Claude Desktop's shortcuts are accelerators compiled into its own menu template, with no
file or API to write to, so its column is **read-only**: it shows the built-in shortcuts
read from a pinned app version, its cells cannot be edited, and Match and copy never
write to it — though its column can be copied _from_. Do not use the bare name "Claude"
for either column; the ambiguity is exactly the mistake this boundary exists to
prevent.

## Language

### The table

**Action**:
Something a user can do that more than one app has a name for, such as "save" or "comment
line". A row of the table. Identified by a dotted lowercase id that is unikeys' own and
never an app's command name.
_Avoid_: Command, shortcut, binding

**App**:
One of the sixteen supported programs. A column of the table. unikeys writes config for
all of them but a read-only app, whose column only shows its built-in shortcuts.
_Avoid_: Editor, target, client

**Chord**:
A key combination, at most two keystrokes, held in unikeys' own canonical notation rather
than any app's. `null` is a chord-shaped value meaning "deliberately not bound", which is
different from having no value at all.
_Avoid_: Shortcut, keybinding, hotkey, key

**Cell**:
What one app binds one action to. The intersection of a row and a column, and the unit the
user actually edits. Identified by the pair `(action, app)`; it has no id of its own.
_Avoid_: Key, entry, binding

**Origin**:
Where a cell's chord came from — the app's shipped defaults, the user's own config file as
unikeys found it, or the user's decision inside unikeys. Provenance, not intent.

**Asserted**:
A cell the user deliberately decided, as opposed to one unikeys merely observed. Distinct
from origin, because deliberately confirming a chord a cell already holds is an assertion
that leaves provenance untouched. Only asserted cells sync.

**Unseen**:
A cell unikeys holds nothing for. Distinct from a cell deliberately unbound. An unseen cell
invites the next launch's import to fill it in; an unbound one is left alone. No cell is
ever removed once it exists.

**Match**:
Giving every app that has an action the same chord, once. A copy, not a subscription —
nothing about the match is remembered, and a later edit to one cell changes that cell alone.

**Batch**:
The set of cells one user gesture produced. A match and a column-wide copy are batches; a
single cell edit is a batch of one. Batches survive sync so the receiving Mac can say what
was done rather than list what changed.

**Conflict**:
Two actions bound to the same chord within one app. A property of a single machine's
bindings. Not to be confused with [[divergence]].
_Avoid_: Clash, collision, overlap

### Sync

**Divergence**:
Two Macs holding different chords for the same cell. Always resolved, never recorded — one
of the two values wins and both Macs end up agreeing.
_Avoid_: Conflict, merge conflict, mismatch

**Revision**:
A number the server allocates to each write, increasing per user. The only authority on
which of two values is newer. Machine clocks are never consulted.

**Device**:
One Mac, registered against an account and given a name by the user. What the review pane
means by "from MacBook". Deliberately not the same identity as the analytics install id.
_Avoid_: Machine, install, client

**Machine-local**:
State that describes one Mac rather than the user's intent, and therefore never syncs:
folder grants, config file paths, the backups location, the analytics install id, the
first-run and onboarding flags, and all sync bookkeeping — the device identity, the pull
cursor, and the revision last seen for each cell.
_Avoid_: Device state, local settings
