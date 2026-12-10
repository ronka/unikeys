import { describe, expect, it } from 'vitest'

import type { ImportResult } from './ipc'
import { importHeadline } from './import-headline'
import type { ImportSummary } from './table/view'

const summary = (divergentRows: number): ImportSummary => ({
  actionsFound: 20,
  appsRead: [],
  divergentRows
})
const result = (appsRead: number): ImportResult => ({
  chords: [],
  statuses: [],
  actionsFound: 24,
  appsRead,
  appsFailed: []
})

describe('importHeadline', () => {
  it('never claims to have read apps it did not read', () => {
    const headline = importHeadline(summary(5), result(0))
    expect(headline.description).toContain('hasn’t read any of your own bindings')
    expect(headline.action).toBe('Show me the table')
  })

  it('leads with the number of conflicts and what to do about them', () => {
    const headline = importHeadline(summary(12), result(3))
    expect(headline.description).toContain('disagree on 12 shortcuts')
    expect(headline.description).toContain('Match')
    expect(headline.description).toContain('Save')
    expect(headline.action).toBe('Show me the conflicts')
  })

  it('uses the singular for one conflict', () => {
    const headline = importHeadline(summary(1), result(2))
    expect(headline.description).toContain('disagree on 1 shortcut.')
    expect(headline.action).toBe('Show me the conflict')
  })

  it('says so when the apps already agree', () => {
    expect(importHeadline(summary(0), result(2)).description).toContain('already agree')
  })
})
