import { useState } from 'react'

import { APPS, type AppId } from '@shared/apps'
import { formatDisplay, parseCanonical, type Chord } from '@shared/chord'
import type { DroppedBinding, ImportResult, WriteResult } from '@shared/ipc'
import type { MatchCandidate, PendingChange } from '@shared/table/reducer'
import { importHeadline } from '@shared/import-headline'
import type { ImportSummary } from '@shared/table/view'
import { count } from '@shared/text'

import { AppLogo } from '@/components/AppLogo'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table'

/**
 * The dialogs.
 *
 * Most are the result of something the user just did — a match that needed a
 * winner, a copy that needs targets, a first-run import, a save — rather than a
 * place they can navigate to, which is why these stayed modal when everything
 * else became a page. Pending changes made the reverse trip: it is a last look
 * at the save you are already reaching for, so it belongs beside that button
 * rather than a page away from it.
 */

/**
 * A dialog that is always open while mounted.
 *
 * The caller decides existence, so `onOpenChange` only ever fires for a
 * dismissal (Escape, the close button, a click outside) and maps straight onto
 * `onClose`.
 *
 * Exported for the onboarding wizard, which must render inside this one dialog
 * rather than stacking a second Radix dialog on top.
 */
export function Modal({
  title,
  description,
  onClose,
  children,
  footer
}: {
  title: string
  description?: string
  onClose: () => void
  children?: React.ReactNode
  footer: React.ReactNode
}): React.JSX.Element {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            // Radix warns when a dialog has no description; these are titled
            // well enough that a second line would only repeat the heading.
            <DialogDescription className="sr-only">{title}</DialogDescription>
          )}
        </DialogHeader>
        {children}
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Choosing a winning chord when matching a divergent row
// ---------------------------------------------------------------------------

/**
 * Matching a row whose apps disagree asks which chord wins. The reducer never
 * picks, because silently choosing would discard the binding the user actually
 * wanted.
 */
export function MatchRowPrompt({
  actionName,
  candidates,
  onChoose,
  onClose
}: {
  actionName: string
  candidates: MatchCandidate[]
  onChoose: (chord: Chord | null) => void
  onClose: () => void
}): React.JSX.Element {
  return (
    <Modal
      title={`Match “${actionName}” everywhere`}
      description="These apps currently disagree. Which chord should they all take? This happens once — a later edit to one app will not follow."
      onClose={onClose}
      footer={
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
      }
    >
      <ul className="space-y-2">
        {candidates.map((candidate, i) => (
          <li key={i} className="bg-card flex items-center gap-3 rounded-lg border p-3">
            <span className="flex-1 font-mono text-[13px]">
              {candidate.chord ? formatDisplay(candidate.chord) : 'not bound'}
            </span>
            <span className="text-muted-foreground text-xs">
              {candidate.apps.map((app) => APPS[app].name).join(', ')}
            </span>
            <Button size="sm" onClick={() => onChoose(candidate.chord)}>
              Use this
            </Button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// Handing one app's bindings to others
// ---------------------------------------------------------------------------

/**
 * "Make these apps match that one." The column-wide twin of the row's Match
 * button, and equally one-shot — the panel says so outright, because a copy this
 * wide is easy to mistake for a standing arrangement.
 *
 * The count comes from `plannedCopy`, the same function that performs the copy,
 * so the number on the button is the change that happens rather than an
 * estimate of it. Zero is a real answer — those apps already agree — and the
 * button says so rather than going quietly dead.
 */
export function CopyBindingsPrompt({
  from,
  candidates,
  changeCount,
  onCopy,
  onClose
}: {
  from: AppId
  /** The apps that can receive, in column order. */
  candidates: AppId[]
  changeCount: (to: AppId[]) => number
  onCopy: (to: AppId[]) => void
  onClose: () => void
}): React.JSX.Element {
  const [selected, setSelected] = useState<AppId[]>([])
  const name = APPS[from].name
  const changes = changeCount(selected)

  return (
    <Modal
      title={`Copy ${name}'s keys to other apps`}
      description={`Every app you pick takes ${name}'s chord for each action it can bind. This happens once — later edits to ${name} will not follow.`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={changes === 0} onClick={() => onCopy(selected)}>
            {selected.length === 0
              ? 'Copy'
              : changes === 0
                ? 'Already matching'
                : `Copy ${count(changes, 'binding')}`}
          </Button>
        </>
      }
    >
      <ul className="space-y-1">
        {candidates.map((app) => (
          <li key={app}>
            <label className="hover:bg-accent flex cursor-pointer items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={selected.includes(app)}
                onCheckedChange={(checked) =>
                  setSelected((current) =>
                    checked === true
                      ? [...current, app]
                      : current.filter((chosen) => chosen !== app)
                  )
                }
              />
              <span className="flex-1 text-sm font-medium">{APPS[app].name}</span>
              <span className="text-muted-foreground text-xs">
                {count(changeCount([app]), 'change')}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {/* Said once, here, rather than in the description: nothing is written
          until the user saves, which is the same promise every other edit
          makes and the reason a copy this large is safe to try. */}
      <p className="text-muted-foreground text-xs">
        Copied keys land as pending changes for you to review before saving.
      </p>
    </Modal>
  )
}

// ---------------------------------------------------------------------------
// First-run import summary
// ---------------------------------------------------------------------------

export function ImportSummaryPanel({
  summary,
  result,
  onClose
}: {
  summary: ImportSummary
  result: ImportResult
  onClose: () => void
}): React.JSX.Element {
  const headline = importHeadline(summary, result)
  return (
    <Modal
      title="Imported your keybindings"
      description={headline.description}
      onClose={onClose}
      footer={<Button onClick={onClose}>{headline.action}</Button>}
    >
      <ImportSummaryBody summary={summary} result={result} />
    </Modal>
  )
}

/**
 * The summary's content without its dialog, so the onboarding wizard can show
 * the same numbers as its final step without stacking a second Radix dialog.
 */
export function ImportSummaryBody({
  summary,
  result
}: {
  summary: ImportSummary
  result: ImportResult
}): React.JSX.Element {
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Stat value={summary.actionsFound} label="actions" />
        <Stat value={result.appsRead} label="apps read" />
        <Stat value={summary.divergentRows} label="rows where your apps disagree" />
      </div>

      {result.appsFailed.length > 0 && (
        <div className="text-destructive text-sm">
          <p>unikeys could not read:</p>
          <ul className="mt-1 space-y-1">
            {result.appsFailed.map((failure) => (
              <li key={failure.app} className="flex items-start gap-2">
                <AppLogo app={failure.app} className="mt-0.5 text-current" />
                <span>
                  <strong className="font-medium">{failure.name}</strong> — {failure.reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

function Stat({ value, label }: { value: number; label: string }): React.JSX.Element {
  return (
    <div className="bg-card rounded-lg border p-3">
      <div className="text-xl font-semibold tabular-nums">{value}</div>
      <div className="text-muted-foreground text-xs">{label}</div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// What is about to be written
// ---------------------------------------------------------------------------

/**
 * Everything that is about to reach real config files. Shown before saving so
 * the decision is informed rather than a leap of faith.
 *
 * Both ways out of a set of pending changes are here — discard them, or save
 * them — because this is the one place that shows what either would do.
 */
export function PendingChangesPrompt({
  changes,
  saving,
  onSave,
  onDiscard,
  onClose
}: {
  changes: PendingChange[]
  saving: boolean
  onSave: () => void
  onDiscard: () => void
  onClose: () => void
}): React.JSX.Element {
  const empty = changes.length === 0

  return (
    <Modal
      title="Pending changes"
      description="Nothing reaches your config files until you save."
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onDiscard} disabled={saving || empty}>
            Discard all
          </Button>
          <Button onClick={onSave} disabled={saving || empty}>
            {saving ? 'Saving…' : 'Save to apps'}
          </Button>
        </>
      }
    >
      {empty ? (
        // Reachable only if the changes go away underneath an open dialog — a
        // revert of the last edit, say — but then it is the honest thing to say.
        <p className="text-muted-foreground text-sm">Nothing has changed since the last save.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Action</TableHead>
              <TableHead>App</TableHead>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {changes.map((change) => (
              <TableRow key={`${change.actionId}:${change.app}`}>
                <TableCell>{change.actionName}</TableCell>
                <TableCell>{APPS[change.app].name}</TableCell>
                <TableCell className="text-faint font-mono">
                  {/* Deliberately not `?? null`: a cell unikeys has never seen
                      is not the same as one that is deliberately unbound, and
                      only the second is a value the app was ever told about. */}
                  {change.previous === undefined ? 'not set' : describeChord(change.previous.chord)}
                </TableCell>
                <TableCell className="text-pending font-mono">
                  {describeChord(change.next.chord)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Modal>
  )
}

/**
 * Asked once, at the first save that would take a backup with nowhere to put
 * one.
 *
 * Not part of onboarding, deliberately: the wizard already asks for thirteen
 * folder grants, and a fourteenth question about a folder that does not matter
 * yet is asked at the wrong moment. Here it is the moment — the user is about
 * to change their config files, which is the only time the copy is worth
 * anything.
 *
 * Declining is a real answer, and the consequence is spelled out rather than
 * left for the button label to imply. A sandboxed unikeys has no third option:
 * it may write into a folder the user picks or into its own container, and the
 * container is not somewhere the user could ever find a backup again.
 */
export function ChooseBackupsPrompt({
  onChoose,
  onSkip,
  onClose
}: {
  onChoose: () => void
  onSkip: () => void
  onClose: () => void
}): React.JSX.Element {
  return (
    <Modal
      title="Where should backups go?"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onSkip}>
            Save without backups
          </Button>
          <Button onClick={onChoose}>Choose folder…</Button>
        </>
      }
    >
      <div className="space-y-3 text-sm">
        <p>
          Before unikeys changes one of your keybinding files it copies the original, so a bad save
          can always be undone. Pick a folder for those copies — somewhere you can find them, like a
          folder in Documents.
        </p>
        <p className="text-muted-foreground">
          You can save without them, but this save will not be undoable from within unikeys. You can
          choose a folder later in Settings.
        </p>
      </div>
    </Modal>
  )
}

function describeChord(canonical: string | null): string {
  if (canonical === null) return 'not bound'
  const chord = parseCanonical(canonical)
  return chord ? formatDisplay(chord) : canonical
}

// ---------------------------------------------------------------------------
// What a save actually did
// ---------------------------------------------------------------------------

/**
 * One line per app and reason rather than one per binding. A save that matched
 * ten rows drops ten bindings for an app the user does not have, and
 * listing each of them by raw action id buries the one thing worth reading.
 */
function groupDropped(
  dropped: readonly DroppedBinding[]
): Array<{ key: string; app: AppId; reason: string; actionIds: string[] }> {
  const groups = new Map<string, { key: string; app: AppId; reason: string; actionIds: string[] }>()
  for (const drop of dropped) {
    const key = `${drop.app}\u0000${drop.reason}`
    const group = groups.get(key) ?? { key, app: drop.app, reason: drop.reason, actionIds: [] }
    group.actionIds.push(drop.actionId)
    groups.set(key, group)
  }
  return [...groups.values()]
}

export function WriteReport({
  result,
  onClose
}: {
  result: WriteResult
  onClose: () => void
}): React.JSX.Element {
  const partial = result.failed.length > 0 && result.written.length > 0

  return (
    <Modal
      title={partial ? 'Saved, but not everywhere' : 'Saved'}
      onClose={onClose}
      footer={<Button onClick={onClose}>Done</Button>}
    >
      <div className="space-y-4 text-sm">
        {result.written.length > 0 && (
          <section>
            <p>Written:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {result.written.map((app) => (
                <li key={app.app}>
                  <strong className="font-medium">{app.name}</strong> —{' '}
                  <code className="font-mono text-xs break-all">{app.path}</code>
                  {app.backupPath && (
                    <div className="text-muted-foreground text-xs">
                      Backed up to <code className="font-mono break-all">{app.backupPath}</code>
                    </div>
                  )}
                  <div className="text-muted-foreground text-xs">{app.reloadHint}</div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.failed.length > 0 && (
          <section className="text-destructive">
            <p>Not written:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {result.failed.map((app) => (
                <li key={app.app}>
                  <strong className="font-medium">{app.name}</strong> — {app.error}
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.skipped.length > 0 && (
          <section className="text-destructive">
            <p>Chords these apps cannot express, so they were not written:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {result.skipped.map((skip, i) => (
                <li key={i}>
                  <strong className="font-medium">{APPS[skip.app].name}</strong> — {skip.actionId}:{' '}
                  {skip.reason}
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.dropped.length > 0 && (
          // Not styled as a failure: a deliberate drop is unikeys doing the right
          // thing — an app is turned off, or is not installed. Only the
          // non-deliberate ones are worth alarming the user about, and those are
          // rare enough not to warrant a second list.
          <section
            className={
              result.dropped.some((drop) => !drop.deliberate)
                ? 'text-destructive'
                : 'text-muted-foreground'
            }
          >
            <p>Not attempted:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {groupDropped(result.dropped).map((group) => (
                <li key={group.key}>
                  <strong className="font-medium">{APPS[group.app].name}</strong>
                  {group.actionIds.length === 1 ? ` — ${group.actionIds[0]}` : ''}: {group.reason}
                  {group.actionIds.length > 1 && ` (${group.actionIds.length} bindings)`}
                </li>
              ))}
            </ul>
          </section>
        )}

        {result.backupDirectory === null ? (
          <p className="text-muted-foreground text-xs">
            No backups folder is set, so nothing was copied before these files were changed. Choose
            one in Settings.
          </p>
        ) : (
          <p className="text-muted-foreground text-xs">
            Backups live in <code className="font-mono break-all">{result.backupDirectory}</code>
          </p>
        )}
      </div>
    </Modal>
  )
}
