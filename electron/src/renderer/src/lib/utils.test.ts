import { describe, expect, it } from 'vitest'

import { cn, formatBytes, severityRank } from './utils'

describe('cn', () => {
  it('merges conflicting tailwind classes with the last one winning', () => {
    expect(cn('px-2 text-xs', 'px-4')).toBe('text-xs px-4')
  })

  it('drops falsy values', () => {
    expect(cn('a', false, undefined, null, 'b')).toBe('a b')
  })
})

describe('formatBytes', () => {
  it('is honest about missing values', () => {
    expect(formatBytes(null)).toBe('unknown')
    expect(formatBytes(undefined)).toBe('unknown')
  })

  it('formats bytes, KiB and MiB', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KiB')
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MiB')
  })
})

describe('severityRank', () => {
  it('orders critical first and unknown last', () => {
    expect(severityRank('CRITICAL')).toBeLessThan(severityRank('HIGH'))
    expect(severityRank('HIGH')).toBeLessThan(severityRank('INFO'))
    expect(severityRank('nonsense')).toBe(5)
  })
})
