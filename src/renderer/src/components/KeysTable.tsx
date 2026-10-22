import { Check, Combine, Copy, Minus, Pin } from 'lucide-react'

import type { AppId } from '@shared/apps'
import { APPS, isWritable } from '@shared/apps'
import type { Chord } from '@shared/chord'
import type { RowMatchState } from '@shared/table/reducer'
import type { CellState, RowView, TableView } from '@shared/table/view'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import { ChordInput } from './ChordInput'

export interface EditTarget {
  actionId: string
  app: AppId
}

interface Props {
  view: TableView
  /** The app the rows are narrowed to, or `null` for every action. */
  appFilter: AppId | null
  onAppFilterChange: (app: AppId | null) => void
  /** Opens the picker for copying this app's bindings into other apps. */
  onStartCopy: (app: AppId) => void
  editing: EditTarget | null
  onStartEdit: (target: EditTarget) => void
  onCommit: (target: EditTarget, chord: Chord | null) => void
  onCancelEdit: () => void
  /** Gives every app that can bind the action the row's chord, once. */
  onMatchRow: (actionId: string) => void
}

/*
 * Sticky layering, bottom to top: the pinned action columns (z-2), then category
 * headings (z-3), then an open chord editor (z-4), then the header row (z-5),
 * then the header's own pinned corner (z-6). A pinned heading has to outrank the
 * pinned columns, or the rows sliding under it push their action name and match
 * button back through it — which reads as a half-drawn row welded below the
 * header. The editor sits above both deliberately: it opens leftwards, straight
 * over them. The whole ladder stays below z-10, which is the sidebar.
 */

/* The header is given an explicit height rather than letting padding and
   line-height produce one, because the category heading's `top` has to equal it
   exactly. As an emergent value the two drift apart the moment the base font
   changes. */
const HEAD =
  'sticky top-0 z-5 h-[33px] border-b border-input bg-card px-[10px] py-0 text-left font-semibold whitespace-nowrap text-muted-foreground'

/* Both leading columns stay put while the app columns scroll: which action a row
   is, and whether its apps already agree, are what make a chord four columns to
   the right mean anything.

   The width is fixed rather than a minimum so the match column's `left` offset
   is exact — under auto layout the action column's width follows its content and
   the two would drift apart. */
const ACTION_COL = 'w-[240px] min-w-[240px] left-0'
const MATCH_COL = 'left-[240px]'

/* Opaque backgrounds, the row tint and the divergence markers live in
   `@layer utilities` in main.css — see the note there. They cannot be utilities
   on these elements because they compose with each other by specificity, which
   is also why `action-cell` and `match-cell` stay as real class names: the CSS
   has to tell the two apart, since only the action cell carries the divergence
   marker and only the match cell carries the end-of-pinned-columns separator. */
const PINNED_CELL = 'sticky z-2 border-b border-border'

export function KeysTable({
  view,
  appFilter,
  onAppFilterChange,
  onStartCopy,
  editing,
  onStartEdit,
  onCommit,
  onCancelEdit,
  onMatchRow
}: Props): React.JSX.Element {
  if (view.rowCount === 0) {
    return <p className="text-muted-foreground p-10 text-center">No actions match your filters.</p>
  }

  return (
    /* The app columns are allowed to overrun the window and scroll sideways, so
       the table takes its content's width and only stretches to fill when there
       is room to spare. Squeezing six columns into the viewport instead would
       make every chord fight for space.

       `border-separate` rather than collapsed: collapsed borders belong to the
       table, not the cell, so they do not travel with a sticky cell and the
       action column would scroll out from under its own row lines. Tailwind's
       preflight sets `border-collapse: collapse` on every table, so this is
       load-bearing, not decoration. */
    <table className="keys-table w-max min-w-full border-separate border-spacing-0 text-[13px]">
      <thead>
        <tr>
          <th className={cn(HEAD, ACTION_COL, 'z-6')}>Action</th>
          {/* The heading is read aloud but not drawn: the column is one icon
              wide, and a word wider than its own contents would push the app
              columns right for nothing. */}
          <th className={cn(HEAD, MATCH_COL, 'match-head z-6')}>
            <span className="sr-only">Match</span>
          </th>
          {view.apps.map((app) => (
            <th key={app} className={HEAD}>
              <AppHead
                app={app}
                filtered={appFilter === app}
                onToggle={() => onAppFilterChange(appFilter === app ? null : app)}
                onCopy={() => onStartCopy(app)}
              />
            </th>
          ))}
        </tr>
      </thead>

      {view.groups.map((group) => (
        <tbody key={group.category}>
          <tr>
            {/* The `+ 2` is the two leading columns, not the app count. The
                label is wrapped so it can stay pinned to the left edge while
                the app columns scroll out from under this full-width cell. */}
            <th
              colSpan={view.apps.length + 2}
              className="bg-background text-faint sticky top-[33px] z-3 border-b border-border px-[10px] pt-[14px] pb-[6px] text-left text-[11px] tracking-[0.08em] uppercase"
            >
              <span className="sticky left-[10px] inline-block">{group.label}</span>
            </th>
          </tr>
          {group.rows.map((row) => (
            <Row
              key={row.action.id}
              row={row}
              apps={view.apps}
              editing={editing}
              onStartEdit={onStartEdit}
              onCommit={onCommit}
              onCancelEdit={onCancelEdit}
              onMatchRow={onMatchRow}
            />
          ))}
        </tbody>
      ))}
    </table>
  )
}

/**
 * A column heading and the two things you can do to a whole column: narrow the
 * table to what this app can bind, and hand this app's bindings to others.
 *
 * Both live on the column they act on rather than in a control above the table.
 * The question each answers — "what can I bind here?", "make the rest match
 * this" — is asked while reading this column, and the answer arrives without
 * the eye leaving it.
 *
 * They are quiet rather than hidden. The pin is the only way to reach the
 * filter, and a control that appears on hover is one most people never find.
 *
 * Nothing here may add vertical box: the header's height is fixed at 33px and
 * the sticky category headings offset themselves by exactly that (see the note
 * on `HEAD`), so a taller heading silently welds them over the first row.
 */
function AppHead({
  app,
  filtered,
  onToggle,
  onCopy
}: {
  app: AppId
  filtered: boolean
  onToggle: () => void
  onCopy: () => void
}): React.JSX.Element {
  const name = APPS[app].name

  return (
    <span className="flex items-center gap-1">
      <span className="mr-0.5">{name}</span>
      <HeadButton
        onClick={onToggle}
        pressed={filtered}
        label={
          filtered
            ? `Showing only actions ${name} can bind — click to show every action`
            : `Show only actions ${name} can bind`
        }
      >
        <Pin className={cn('size-3.5', filtered && 'fill-current')} />
      </HeadButton>
      <HeadButton onClick={onCopy} label={`Copy ${name}'s keys to other apps`}>
        <Copy className="size-3.5" />
      </HeadButton>
    </span>
  )
}

/**
 * Two icons in a 33px header say very little on their own, so both carry a
 * tooltip rather than the native `title` they started with: a hint that takes
 * a second to appear is one nobody waits for, and these are the only
 * explanation the column controls get.
 *
 * `asChild` matters here — the trigger must *be* the button rather than wrap it
 * in another element, or the header grows and takes the sticky category
 * headings out of alignment with it. The label doubles as the button's
 * accessible name, which an icon alone does not have.
 */
function HeadButton({
  onClick,
  label,
  pressed,
  children
}: {
  onClick: () => void
  label: string
  pressed?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    /* `disableHoverableContent`, or moving from one icon to its neighbour
       leaves the first tooltip up: the open tooltip hangs below and to the
       right of its icon, so the pointer's path to the next icon runs straight
       through the grace area Radix keeps open for a pointer heading towards
       the content. Only one tooltip shows at a time, so the second never
       opens. Nothing in these tooltips is worth reaching for with the mouse. */
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          aria-pressed={pressed}
          className={cn(
            'leading-none',
            pressed
              ? 'text-primary'
              : 'text-muted-foreground opacity-40 hover:text-foreground hover:opacity-100'
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      {/* Downwards: upwards would put it over the search box, and the column
          it belongs to is the one below. */}
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

function Row({
  row,
  apps,
  editing,
  onStartEdit,
  onCommit,
  onCancelEdit,
  onMatchRow
}: Omit<Props, 'view' | 'appFilter' | 'onAppFilterChange' | 'onStartCopy'> & {
  row: RowView
  apps: AppId[]
}): React.JSX.Element {
  // Agreement is the quiet state and divergence is the one worth finding, so
  // only the row marker differs — the cells themselves stay unstyled.
  const className = [
    row.divergent ? 'row-divergent' : 'row-agree',
    row.hasPending ? 'row-pending' : ''
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <tr className={className}>
      {/* Extra left padding keeps the name clear of the divergence marker. */}
      <td className={cn(PINNED_CELL, ACTION_COL, 'action-cell py-[6px] pr-[10px] pl-[14px]')}>
        <span className="block">{row.action.name}</span>
        <span className="text-faint block font-mono text-[10px]">{row.action.id}</span>
      </td>

      <td
        className={cn(
          PINNED_CELL,
          MATCH_COL,
          'match-cell w-[1%] px-[8px] py-[6px] whitespace-nowrap'
        )}
      >
        <MatchButton state={row.match} onClick={() => onMatchRow(row.action.id)} />
      </td>

      {apps.map((app, index) => {
        const cell = row.cells[app]
        const isEditing = editing?.actionId === row.action.id && editing.app === app

        return (
          <td
            key={app}
            className={cn(
              'relative min-w-[150px] border-b border-border px-[6px] py-[4px] align-middle',
              // The open editor paints over neighbouring rows — including the
              // sticky category headings and the pinned columns it opens towards.
              isEditing && 'z-4'
            )}
          >
            {/* The cell stays mounted while editing so the column keeps its width
                and the row its height; the editor floats above it rather than
                shoving every other column sideways. Dimmed rather than hidden,
                which is what keeps the table from jumping on click. */}
            <div className={isEditing ? 'opacity-25' : undefined} inert={isEditing}>
              <Cell
                cell={cell}
                onEdit={() => onStartEdit({ actionId: row.action.id, app })}
                appName={APPS[app].name}
                actionName={row.action.name}
                readOnly={!isWritable(app)}
              />
            </div>
            {isEditing && (
              // The last column opens leftwards so the editor stays inside the
              // table's right edge rather than hanging off the end of it.
              <div
                className={cn(
                  'absolute top-1/2 -translate-y-1/2',
                  index === apps.length - 1 ? 'right-0 left-auto' : 'left-0'
                )}
              >
                <ChordInput
                  value={cell?.kind === 'bound' ? cell.chord : null}
                  targets={[app]}
                  onCommit={(chord) => onCommit({ actionId: row.action.id, app }, chord)}
                  onCancel={onCancelEdit}
                />
              </div>
            )}
          </td>
        )
      })}
    </tr>
  )
}

const MATCH_LABELS: Record<RowMatchState, string> = {
  available: 'Give every app that can bind this the same chord — once, as a pending change',
  settled: 'Every app that can bind this already has the same chord',
  empty: 'Nothing to spread yet — no app has a chord for this action'
}

/**
 * The row's Match button: give every app that can bind this action the same
 * chord, once. An icon rather than the word, because it repeats down every row
 * and a labelled button is a column of the same word read forty times.
 *
 * A row with nothing to do says so by going quiet rather than accepting a press
 * with no visible result — which is what made the link toggle it replaced feel
 * broken. `aria-disabled` rather than `disabled`, and the press is refused in
 * the handler instead: Chromium drops mouse events on a disabled control, so
 * the tooltip explaining why it is quiet would be the one state that could
 * never be read. It is the accessible name too, since no icon explains itself.
 */
function MatchButton({
  state,
  onClick
}: {
  state: RowMatchState
  onClick: () => void
}): React.JSX.Element {
  const idle = state !== 'available'
  const label = MATCH_LABELS[state]

  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={() => !idle && onClick()}
          aria-disabled={idle}
          aria-label={label}
          className={cn(
            'flex items-center rounded-md border px-[6px] py-[3px]',
            idle
              ? 'text-faint cursor-default border-transparent bg-transparent'
              : 'border-input bg-card text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          {state === 'available' ? (
            <Combine className="size-3.5" />
          ) : state === 'settled' ? (
            // A tick is "these agree"; an empty row has agreed to nothing, so a
            // dash rather than a claim the table cannot back up.
            <Check className="size-3.5" />
          ) : (
            <Minus className="size-3.5" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

const CHORD = 'font-mono text-[13px] tracking-[0.02em]'

function Cell({
  cell,
  onEdit,
  appName,
  actionName,
  readOnly
}: {
  cell: CellState | undefined
  onEdit: () => void
  appName: string
  actionName: string
  /** The app's shortcuts are built in, so the cell shows its chord and nothing more. */
  readOnly: boolean
}): React.JSX.Element | null {
  if (cell === undefined) return null

  // Not-applicable is not clickable: there is no command to bind to, so
  // offering an edit would promise something unikeys cannot deliver.
  if (cell.kind === 'not-applicable') {
    return (
      <span
        className="text-faint inline-block px-[6px] py-[3px]"
        title={`${appName} has no equivalent for ${actionName}`}
      >
        —
      </span>
    )
  }

  // Not a button: an editor that opens on a cell nothing can save would promise
  // a change unikeys cannot make. No `def` badge either — every chord in a
  // built-in column is a default, so the badge would say nothing.
  if (readOnly) {
    return (
      <span
        className="inline-block cursor-default px-[6px] py-[3px]"
        title={`Built into ${appName}; unikeys cannot change it`}
      >
        <span
          className={cn(
            CHORD,
            cell.kind === 'bound' ? 'text-muted-foreground' : 'text-faint italic'
          )}
        >
          {cell.kind === 'bound' ? cell.display : 'not bound'}
        </span>
      </span>
    )
  }

  const chordTone = cell.pending
    ? 'text-pending'
    : cell.kind === 'unbound'
      ? 'text-faint italic'
      : cell.origin === 'default'
        ? 'text-muted-foreground'
        : 'text-foreground font-semibold'

  return (
    <button
      type="button"
      className="hover:border-input hover:bg-accent flex w-full items-center gap-[6px] border border-transparent bg-transparent px-[6px] py-[3px] text-left"
      onClick={onEdit}
      aria-label={`${actionName} in ${appName}`}
    >
      {cell.kind === 'bound' ? (
        <>
          <span className={cn(CHORD, chordTone)}>{cell.display}</span>
          {/* Origin is what explains why the apps diverged in the first place,
              so it stays visible rather than hiding behind a tooltip. */}
          {cell.origin === 'default' && (
            <span
              className="text-faint rounded-[3px] border border-border px-[3px] text-[9px] tracking-[0.06em] uppercase"
              title="This app's shipped default"
            >
              def
            </span>
          )}
        </>
      ) : (
        <span className={cn(CHORD, chordTone)}>not bound</span>
      )}
    </button>
  )
}
