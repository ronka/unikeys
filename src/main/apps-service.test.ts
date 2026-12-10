/**
 * `importFromApps` against the checked-in `dev-home/` tree, read for real the
 * way `dev-home.test.ts` reads it. Nothing is mocked and nothing is written.
 */

import { resolve } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { APP_IDS, type AppId } from '../shared/apps'
import { CATALOGUE } from '../shared/catalogue'
import { createEmptyStore, type Store } from '../shared/store/types'
import { importFromApps } from './apps-service'

const DEV_HOME = resolve(__dirname, '..', '..', 'dev-home')
const previousHome = process.env.UNIKEYS_DEV_HOME

beforeAll(() => {
  process.env.UNIKEYS_DEV_HOME = DEV_HOME
})

afterAll(() => {
  if (previousHome === undefined) delete process.env.UNIKEYS_DEV_HOME
  else process.env.UNIKEYS_DEV_HOME = previousHome
})

function storeWithOnly(apps: readonly AppId[]): Store {
  const store = createEmptyStore()
  for (const app of APP_IDS) store.apps[app] = { ...store.apps[app], enabled: apps.includes(app) }
  return store
}

describe('importFromApps', () => {
  it('does not report an app waiting for its config location as a failed read', () => {
    // Obsidian has no standard location, so with no path set it is waiting on
    // the user — the same state as a pending grant, and counted as such by
    // the onboarding results step. Listing it here too showed it twice.
    const result = importFromApps(storeWithOnly(['obsidian']), CATALOGUE)

    const obsidian = result.statuses.find((status) => status.app === 'obsidian')
    expect(obsidian?.health).toBe('config-path-required')
    expect(result.appsFailed).toEqual([])
    expect(result.appsRead).toBe(0)
  })

  it('still counts an app it could read', () => {
    const result = importFromApps(storeWithOnly(['vscode']), CATALOGUE)

    expect(result.appsRead).toBe(1)
    expect(result.appsFailed).toEqual([])
  })
})
