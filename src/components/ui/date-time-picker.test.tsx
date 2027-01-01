// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { DateTimePicker } from './date-time-picker'

const getDay = (name: RegExp) =>
  screen.findByRole<HTMLButtonElement>('button', { name })

describe('DateTimePicker', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2027, 0, 14, 23, 30), toFake: ['Date'] })
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('allows today but not tomorrow when the future is disabled', async () => {
    const onChange = vi.fn()
    render(
      <DateTimePicker
        value="2027-01-10T09:00"
        onChange={onChange}
        disableFuture
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Date' }))

    expect((await getDay(/January 15th, 2027/)).disabled).toBe(true)

    fireEvent.click(await getDay(/January 14th, 2027/))
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-01-14T09:00')
  })

  it('can still change the time of a date in the future', () => {
    const onChange = vi.fn()
    render(
      <DateTimePicker
        value="2027-03-15T09:00"
        onChange={onChange}
        disableFuture
      />,
    )
    fireEvent.change(screen.getByLabelText('Time'), {
      target: { value: '10:30' },
    })

    expect(onChange).toHaveBeenCalledExactlyOnceWith('2027-03-15T10:30')
  })
})
