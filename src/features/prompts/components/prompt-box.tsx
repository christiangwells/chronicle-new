import type React from 'react'

import type { Prompt } from '~/generated/prisma/client'

interface PromptBoxProps {
  prompt: Pick<Prompt, 'name' | 'body'>
  showName?: boolean
}

export const PromptBox: React.FC<PromptBoxProps> = ({
  prompt: { name, body },
  showName = true,
}) => {
  return (
    <div className="bg-muted flex flex-col gap-1 rounded-md px-3 py-2">
      {showName && name && (
        <p className="text-muted-foreground text-xs font-medium">{name}</p>
      )}
      <p className="wrap-break-word whitespace-pre-line">{body}</p>
    </div>
  )
}
