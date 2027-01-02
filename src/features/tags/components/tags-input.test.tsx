// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { TagInput } from '~/features/tags/lib'

import { TagsInput } from './tags-input'

vi.mock('~/features/tags/data/get-tags', () => ({ getTags: vi.fn() }))

const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
let tags: TagInput[]

function TestForm() {
  const [value, setValue] = React.useState<TagInput[]>([])
  tags = value

  return (
    <form onSubmit={onSubmit}>
      <TagsInput value={value} onChange={setValue} />
    </form>
  )
}

const getInput = () => screen.getByLabelText<HTMLInputElement>('Tags')

const type = (text: string) =>
  fireEvent.change(getInput(), { target: { value: text } })

/** Press a key, and return whether the browser would go on to do its default action. */
const press = (key: string) => fireEvent.keyDown(getInput(), { key })

describe('TagsInput', () => {
  beforeEach(() => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity } },
    })
    queryClient.setQueryData(
      ['tags'],
      [
        { id: 1, text: 'work' },
        { id: 2, text: 'party' },
      ],
    )
    render(
      <QueryClientProvider client={queryClient}>
        <TestForm />
      </QueryClientProvider>,
    )
    fireEvent.focus(getInput())
  })

  afterEach(cleanup)

  it.each(['Enter', 'Tab', ','])('adds typed text as a tag on %s', (key) => {
    type('one')
    press(key)
    expect(getInput().value).toBe('')

    type('two')
    press(key)
    expect(getInput().value).toBe('')

    expect(tags).toEqual([
      { type: 'new', text: 'one' },
      { type: 'new', text: 'two' },
    ])
  })

  it.each(['Enter', 'Tab', ','])('reuses an existing tag on %s', (key) => {
    type('Work')
    press(key)

    expect(tags).toEqual([{ type: 'existing', id: 1, text: 'work' }])
    expect(getInput().value).toBe('')
  })

  it('adds what was typed, not a tag that contains it', () => {
    type('art')
    press('Enter')

    expect(tags).toEqual([{ type: 'new', text: 'art' }])
  })

  it("doesn't add the same tag twice", () => {
    type('one')
    press('Enter')
    type('ONE')
    press('Enter')

    expect(tags).toEqual([{ type: 'new', text: 'one' }])
    expect(getInput().value).toBe('')
  })

  it('only lets Enter submit the form when nothing is typed', () => {
    type('one')
    expect(press('Enter')).toBe(false)
    expect(press('Enter')).toBe(true)
  })
})
