import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAppStore } from './store'
import type { JobEventPayload } from './types'

function event(
  overrides: Record<string, unknown> = {},
  category: JobEventPayload['category'] = 'started',
): JobEventPayload {
  return {
    category,
    event: { job_id: 'J1', kind: 'full_device_scan', seq: 1, ts: 1, ...overrides },
  }
}

describe('job event application', () => {
  beforeEach(() => {
    vi.stubGlobal('window', {
      ...globalThis.window,
      vscanner: {
        invoke: vi.fn().mockResolvedValue({ ok: true, result: [] }),
      },
    })
    useAppStore.getState().resetJobStream()
  })

  it('started clears the previous stream for a new job', () => {
    const store = useAppStore.getState()
    store.applyJobEvent(event({ finding: { id: 'f1' } }, 'finding'))
    expect(useAppStore.getState().findings).toHaveLength(1)
    store.applyJobEvent(event({ job_id: 'J2' }))
    const state = useAppStore.getState()
    expect(state.activeJob).toEqual({ job_id: 'J2', kind: 'full_device_scan' })
    expect(state.findings).toEqual([])
  })

  it('progress is recorded with bounds as sent', () => {
    useAppStore
      .getState()
      .applyJobEvent(event({ current: 3, total: 10, unit: 'apps', context: 'x' }, 'progress'))
    expect(useAppStore.getState().progress).toEqual({
      current: 3,
      total: 10,
      unit: 'apps',
      context: 'x',
    })
  })

  it('log lines are capped so a chatty job cannot grow without bound', () => {
    const apply = useAppStore.getState().applyJobEvent
    for (let index = 0; index < 520; index += 1) {
      apply(event({ level: 'info', message: `line ${index}` }, 'log'))
    }
    const logs = useAppStore.getState().logs
    expect(logs).toHaveLength(500)
    expect(logs[logs.length - 1].message).toBe('line 519')
  })

  it('a terminal listing result becomes the inventory', () => {
    useAppStore.getState().applyJobEvent(
      event(
        {
          kind: 'app_listing',
          outcome: 'succeeded',
          result: [{ package_name: 'com.example', label: 'Example' }],
        },
        'terminal',
      ),
    )
    expect(useAppStore.getState().inventory[0].package_name).toBe('com.example')
    expect(useAppStore.getState().activeJob).toBeNull()
  })

  it('a terminal scan bundle is remembered and marks the scan completed', () => {
    useAppStore.getState().applyJobEvent(
      event(
        {
          outcome: 'succeeded',
          result: {
            summary: { total_apps: 1, findings_total: 2 },
            apps: [],
          },
        },
        'terminal',
      ),
    )
    const state = useAppStore.getState()
    expect(state.lastScanStatus).toBe('succeeded')
    expect(state.lastBundle?.summary.findings_total).toBe(2)
  })
})
