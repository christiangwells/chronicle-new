import { createServerFn } from '@tanstack/react-start'

import { updateEntrySchema } from '~/features/entries/lib'
import { saveExistingEntry } from '~/features/entries/lib/save-entry'
import type { EntryWithTags } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const updateEntry = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(updateEntrySchema)
  .handler(
    ({ context, data: { id, input } }): Promise<EntryWithTags> =>
      saveExistingEntry(context.session.user.id, id, input),
  )
