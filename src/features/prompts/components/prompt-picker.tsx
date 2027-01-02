import type React from 'react'

import { useGetPromptsSuspenseQuery } from '~/features/prompts/data/get-prompts'

import { PromptBox } from './prompt-box'
import { PromptCombobox } from './prompt-combobox'

interface PromptPickerProps {
  value: number | null
  onChange: (value: number | null) => void
  /** The prompt the entry was saved with, which is offered even if it's since been archived */
  savedPromptId?: number | null
}

export const PromptPicker: React.FC<PromptPickerProps> = ({
  value,
  onChange,
  savedPromptId,
}) => {
  const { data: prompts } = useGetPromptsSuspenseQuery()
  const availablePrompts = prompts.filter(
    ({ id, archivedAt }) => !archivedAt || id === savedPromptId || id === value,
  )
  const selectedPrompt = availablePrompts.find(({ id }) => id === value) ?? null

  if (availablePrompts.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <PromptCombobox
        prompts={availablePrompts}
        value={selectedPrompt}
        onChange={(prompt) => onChange(prompt?.id ?? null)}
        placeholder="Choose a prompt"
      />
      {selectedPrompt && <PromptBox prompt={selectedPrompt} showName={false} />}
    </div>
  )
}
