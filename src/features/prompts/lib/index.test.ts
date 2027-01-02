import { describe, expect, it } from 'vitest'

import {
  comparePrompts,
  getPromptLabel,
  isPromptNameTaken,
  matchesPrompt,
} from '.'

const named = { name: 'Gratitude', body: 'List three good things' }
const unnamed = { name: null, body: 'What went well?\n\n- Today\n- This week' }

describe('getPromptLabel', () => {
  it('uses the name, or the body on one line without one', () => {
    expect(getPromptLabel(named)).toBe('Gratitude')
    expect(getPromptLabel(unnamed)).toBe('What went well? - Today - This week')
  })
})

describe('comparePrompts', () => {
  it('sorts by label', () => {
    const prompts = [unnamed, named, { name: 'morning', body: 'A' }]
    expect(prompts.sort(comparePrompts).map(getPromptLabel)).toEqual([
      'Gratitude',
      'morning',
      'What went well? - Today - This week',
    ])
  })
})

describe('matchesPrompt', () => {
  it.each([
    [named, 'GRAT', true],
    [named, 'three', true],
    [named, 'week', false],
    [unnamed, 'this week', true],
    [unnamed, 'null', false],
  ])('%o matches %s: %s', (prompt, query, expected) => {
    expect(matchesPrompt(prompt, query)).toBe(expected)
  })
})

describe('isPromptNameTaken', () => {
  const prompts = [
    { id: 1, name: 'Gratitude' },
    { id: 2, name: null },
  ]

  it('ignores case, the prompt itself, and unnamed prompts', () => {
    expect(isPromptNameTaken(prompts, ' gratitude ')).toBe(true)
    expect(isPromptNameTaken(prompts, 'gratitude', 1)).toBe(false)
    expect(isPromptNameTaken(prompts, '')).toBe(false)
    expect(isPromptNameTaken(prompts, 'Other')).toBe(false)
  })
})
