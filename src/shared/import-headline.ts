/** The first-run summary's lead sentence, kept pure so it can be tested. */

import type { ImportResult } from './ipc'
import type { ImportSummary } from './table/view'
import { count } from './text'

/**
 * What the first-run summary says, led by the one number that tells the user
 * what to do next. The stats grid underneath is proof; this is the instruction.
 *
 * Written from the result rather than as fixed copy because the old fixed line,
 * "unikeys read the apps you picked", was false for most App Store users —
 * they had read nothing, and were told otherwise.
 */
export function importHeadline(
  summary: ImportSummary,
  result: ImportResult
): { description: string; action: string } {
  if (result.appsRead === 0) {
    return {
      description:
        'unikeys hasn\u2019t read any of your own bindings yet, so the table shows only each app\u2019s built-in shortcuts. Grant access from the Apps page to bring in yours.',
      action: 'Show me the table'
    }
  }
  if (summary.divergentRows === 0) {
    return {
      description:
        'Your apps already agree on every shortcut unikeys knows about. Nothing was written to them.',
      action: 'Show me the table'
    }
  }
  return {
    description:
      `Your apps disagree on ${count(summary.divergentRows, 'shortcut')}. Start with the highlighted rows: ` +
      'Match picks one chord for every app in the row. Nothing is written until you press Save.',
    action: summary.divergentRows === 1 ? 'Show me the conflict' : 'Show me the conflicts'
  }
}
