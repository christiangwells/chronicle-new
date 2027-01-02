import type React from 'react'

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
} from '~/components/ui/sidebar'
import { PromptCombobox } from '~/features/prompts/components/prompt-combobox'
import { useGetPromptsSuspenseQuery } from '~/features/prompts/data/get-prompts'

interface PromptFilterProps {
  value: number | undefined
  onChange: (value: number | undefined) => void
}

export const PromptFilter: React.FC<PromptFilterProps> = ({
  value,
  onChange,
}) => {
  const { data: prompts } = useGetPromptsSuspenseQuery()
  // Archived prompts are included, as they can still have entries
  const usedPrompts = prompts.filter(
    ({ id, entryCount }) => entryCount > 0 || id === value,
  )

  if (usedPrompts.length === 0) return null

  return (
    <SidebarGroup>
      <SidebarGroupLabel>Prompt</SidebarGroupLabel>
      <SidebarGroupContent className="px-2">
        <PromptCombobox
          prompts={usedPrompts}
          value={usedPrompts.find(({ id }) => id === value) ?? null}
          onChange={(prompt) => onChange(prompt?.id)}
          placeholder="Any prompt"
          showCounts
          className="bg-background w-full"
        />
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
