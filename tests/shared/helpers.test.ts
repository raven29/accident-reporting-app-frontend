import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  all,
  getCurrentApproxTime,
  localDateString,
  minLen,
  notFuture,
  optionalDate,
  postcode,
  required,
  timeOptions,
} from '../../src/shared/helpers'

describe('required', () => {
  it.each(['', '   '])('rejects blank value %j', (value) => {
    expect(required({ value })).toBe('Required')
  })

  it('accepts non-blank value', () => {
    expect(required({ value: 'x' })).toBeUndefined()
  })
})

describe('timeOptions', () => {
  it('contains 96 quarter-hour slots', () => {
    expect(timeOptions).toHaveLength(96)
    expect(timeOptions[0]).toBe('00:00')
    expect(timeOptions[1]).toBe('00:15')
    expect(timeOptions[95]).toBe('23:45')
  })
})

describe('date helpers', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('rounds current time to nearest 15 minutes', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 10, 22, 0))
    expect(getCurrentApproxTime()).toBe('10:15')
    vi.setSystemTime(new Date(2026, 0, 1, 10, 23, 0))
    expect(getCurrentApproxTime()).toBe('10:30')
  })

  it('rolls over the hour when rounding up', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 10, 53, 0))
    expect(getCurrentApproxTime()).toBe('11:00')
  })

  it('returns the local date in ISO format', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 7, 23, 30, 0))
    expect(localDateString()).toBe('2026-06-07')
  })

  describe('notFuture', () => {
    it('requires a value', () => {
      expect(notFuture({ value: '' })).toBe('Required')
    })

    it('rejects future dates and accepts today/past', () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date(2026, 5, 7, 12, 0, 0))
      expect(notFuture({ value: '2026-06-08' })).toBe(
        'Date cannot be in the future',
      )
      expect(notFuture({ value: '2026-06-07' })).toBeUndefined()
      expect(notFuture({ value: '2020-01-01' })).toBeUndefined()
    })
  })

  describe('optionalDate', () => {
    it('allows empty value', () => {
      expect(optionalDate({ value: '' })).toBeUndefined()
    })

    it('validates non-empty value', () => {
      expect(optionalDate({ value: '2999-01-01' })).toBe(
        'Date cannot be in the future',
      )
    })
  })
})

describe('postcode', () => {
  it.each(['', 'SW1A 1AA', 'sw1a1aa', 'M1 1AE', 'B33 8TH', ' EC1A 1BB '])(
    'accepts %j',
    (value) => {
      expect(postcode({ value })).toBeUndefined()
    },
  )

  it.each(['12345', 'ABC', 'SW1A 1A', 'hello world'])('rejects %j', (value) => {
    expect(postcode({ value })).toBe('Invalid postcode')
  })
})

describe('minLen', () => {
  const validator = minLen(3)

  it('rejects too-short trimmed values', () => {
    expect(validator({ value: ' ab ' })).toBe('Enter at least 3 characters')
  })

  it('accepts values of sufficient length', () => {
    expect(validator({ value: 'abc' })).toBeUndefined()
  })
})

describe('all', () => {
  it('returns the first error', () => {
    expect(all(required, minLen(3))({ value: '' })).toBe('Required')
    expect(all(required, minLen(3))({ value: 'a' })).toBe(
      'Enter at least 3 characters',
    )
  })

  it('returns undefined when all validators pass', () => {
    expect(all(required, minLen(3))({ value: 'abcd' })).toBeUndefined()
  })

  it('returns undefined with no validators', () => {
    expect(all()({ value: '' })).toBeUndefined()
  })
})
