import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { z } from 'zod'

import { Card, CardContent } from '~/components/ui/card'
import { EditEntry } from '~/features/entries/components/entry/edit'
import { createEntry } from '~/features/entries/data/create'
import type { EntryInput } from '~/features/entries/lib'
import { getEntryContext } from '~/features/entries/lib/entry-context'
import { EntryContextType } from '~/features/entries/types'
import { useGetPromptsSuspenseQuery } from '~/features/prompts/data/get-prompts'
import { promptIdSchema } from '~/features/prompts/lib'

export const Route = createFileRoute('/_authed/entries/new')({
  validateSearch: z.object({
    prompt: promptIdSchema.optional().catch(undefined),
  }),
  component: RouteComponent,
})

function RouteComponent() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const search = Route.useSearch()
  const { data: prompts } = useGetPromptsSuspenseQuery()
  // Ignore prompts that can't be chosen, e.g. from an old link
  const initialPrompt = prompts.find(
    ({ id, archivedAt }) => id === search.prompt && !archivedAt,
  )

  const onSubmit = async (input: EntryInput) => {
    const entry = await createEntry({ data: { input } })
    await Promise.all([
      router.invalidate(),
      queryClient.invalidateQueries({ queryKey: ['entries'] }),
      queryClient.invalidateQueries({ queryKey: ['tags'] }),
      queryClient.invalidateQueries({ queryKey: ['prompts'] }),
    ])
    router.navigate({
      to: '/entries/by/$contextType/$contextId/$entryId',
      params: {
        ...getEntryContext(entry, EntryContextType.date),
        entryId: entry.uuid,
      },
    })
  }

  return (
    <div className="flex w-full">
      <div className="bg-muted/80 top-(--header-height) h-[calc(100svh-var(--header-height))]! flex-1">
        <div className="top-(--header-height) h-[calc(100svh-var(--header-height))]! p-4">
          <Card className="mx-auto h-full max-w-7xl">
            <CardContent className="flex h-full flex-col">
              <EditEntry
                initialPromptId={initialPrompt?.id}
                onCancel={() => router.history.back()}
                onSubmit={onSubmit}
                onDelete={() => {}} // TODO: make this be tied to including an existing entry
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
