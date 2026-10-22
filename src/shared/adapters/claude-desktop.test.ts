import { describe, expect, it } from 'vitest'

import { APPS, isWritable } from '../apps'
import { CATALOGUE } from '../catalogue'
import { formatCanonical } from '../chord'
import { CLAUDE_DESKTOP_DEFAULTS, claudeDesktopAdapter } from './claude-desktop'

describe('Claude Desktop adapter', () => {
  it('is read-only and has nowhere to look', () => {
    expect(isWritable('claude-desktop')).toBe(false)
    expect(APPS['claude-desktop'].configPaths).toEqual([])
    expect(APPS['claude-desktop'].grantPath).toBeNull()
  })

  it('serves its built-in shortcuts as defaults', () => {
    const report = claudeDesktopAdapter.defaults('claude-desktop')
    expect(report.availability).toBe('partial')
    expect(report.note).toContain('3.6556.1')
    expect(report.bindings).toHaveLength(Object.keys(CLAUDE_DESKTOP_DEFAULTS).length)
    for (const binding of report.bindings) expect(binding.source).toBe('default')
  })

  // A catalogue command with no default behind it would import as nothing,
  // which is the empty cell this column exists to fill.
  it('has a default for every command the catalogue maps to it', () => {
    const mapped = CATALOGUE.actions.flatMap((action) => {
      const command = action.commands['claude-desktop']
      return command === undefined ? [] : [command]
    })
    expect(mapped.length).toBeGreaterThan(0)
    for (const command of mapped) expect(CLAUDE_DESKTOP_DEFAULTS).toHaveProperty([command])
  })

  it('reports ⌘J for Toggle Terminal Panel', () => {
    const action = CATALOGUE.actions.find((candidate) => candidate.id === 'terminal.toggle')!
    const command = action.commands['claude-desktop']!
    expect(formatCanonical(CLAUDE_DESKTOP_DEFAULTS[command])).toBe('cmd+j')
  })

  it('finds no user bindings and refuses to write', () => {
    expect(claudeDesktopAdapter.parse('anything')).toEqual({ ok: true, bindings: [], problems: [] })
    expect(claudeDesktopAdapter.merge('', []).ok).toBe(false)
  })
})
