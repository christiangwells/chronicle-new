import { createServerFn } from '@tanstack/react-start'

import { createEntrySchema } from '~/features/entries/lib'
import { saveNewEntry } from '~/features/entries/lib/save-entry'
import type { EntryWithTags } from '~/features/entries/types'
import { authMiddleware } from '~/lib/auth/middleware'

export const createEntry = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(createEntrySchema)
  .handler(
    ({ context, data: { input } }): Promise<EntryWithTags> =>
      saveNewEntry(context.session.user.id, input),
  )
