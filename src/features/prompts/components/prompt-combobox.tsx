import type React from 'react'

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '~/components/ui/combobox'
import { getPromptLabel, matchesPrompt } from '~/features/prompts/lib'
import type { PromptWithCount } from '~/features/prompts/types'

interface PromptComboboxProps {
  prompts: PromptWithCount[]
  value: PromptWithCount | null
  onChange: (value: PromptWithCount | null) => void
  placeholder: string
  showCounts?: boolean
  className?: string
}

export const PromptCombobox: React.FC<PromptComboboxProps> = ({
  prompts,
  value,
  onChange,
  placeholder,
  showCounts = false,
  className,
}) => {
  return (
    <Combobox<PromptWithCount>
      items={prompts}
      value={value}
      onValueChange={onChange}
      itemToStringLabel={getPromptLabel}
      isItemEqualToValue={(item, selected) => item.id === selected.id}
      filter={matchesPrompt}
      autoHighlight
    >
      <ComboboxInput
        aria-label="Prompt"
        placeholder={placeholder}
        showClear={value !== null}
        className={className}
      />
      <ComboboxContent>
        <ComboboxList>
          {(prompt: PromptWithCount) => (
            <ComboboxItem key={prompt.id} value={prompt}>
              <span className="flex-1 truncate">{getPromptLabel(prompt)}</span>
              {showCounts && (
                <span className="text-muted-foreground text-xs tabular-nums">
                  {prompt.entryCount}
                </span>
              )}
            </ComboboxItem>
          )}
        </ComboboxList>
        <ComboboxEmpty>No matching prompts</ComboboxEmpty>
      </ComboboxContent>
    </Combobox>
  )
}
