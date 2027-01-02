import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'

import { Card, CardContent } from '~/components/ui/card'
import { EditEntry } from '~/features/entries/components/entry/edit'
import { deleteEntry } from '~/features/entries/data/delete'
import { getEntryByUuid } from '~/features/entries/data/get-by-uuid'
import { updateEntry } from '~/features/entries/data/update'
import type { EntryInput } from '~/features/entries/lib'
import {
  type EntryContext,
  getEntryContextAfterEdit,
  isInEntryContext,
} from '~/features/entries/lib/entry-context'

export const Route = createFileRoute(
  '/_authed/entries/by/$contextType/$contextId/$entryId/edit',
)({
  loader: ({ params: { contextType, contextId, entryId } }) =>
    getEntryByUuid({
      data: { uuid: entryId, entryContext: { contextType, contextId } },
    }),
  component: RouteComponent,
})

function RouteComponent() {
  const entry = Route.useLoaderData()
  const params = Route.useParams()
  const router = useRouter()
  const queryClient = useQueryClient()

  const invalidate = () =>
    Promise.all([
      router.invalidate(),
      queryClient.invalidateQueries({ queryKey: ['entries'] }),
      queryClient.invalidateQueries({ queryKey: ['tags'] }),
      queryClient.invalidateQueries({ queryKey: ['prompts'] }),
    ])

  const navigateToEntry = (context: EntryContext) =>
    router.navigate({
      to: '/entries/by/$contextType/$contextId/$entryId',
      params: { ...context, entryId: params.entryId },
    })

  const onSubmit = async (input: EntryInput) => {
    const updatedEntry = await updateEntry({ data: { id: entry.id, input } })

    if (isInEntryContext(updatedEntry, params)) {
      await invalidate()
      await navigateToEntry(params)
    } else {
      // Leave first, as reloading the entry in a context it's no longer in is a 404
      await navigateToEntry(getEntryContextAfterEdit(updatedEntry, params))
      await invalidate()
    }
  }

  const onDelete = async () => {
    await deleteEntry({ data: { id: entry.id } })
    await invalidate()
    router.navigate({ to: '/entries/by/$contextType/$contextId', params })
  }

  return (
    <div className="top-(--header-height) h-[calc(100svh-var(--header-height))]! p-4">
      <Card className="h-full">
        <CardContent className="flex h-full flex-col">
          <EditEntry
            entry={entry}
            onCancel={() => void navigateToEntry(params)}
            onSubmit={onSubmit}
            onDelete={onDelete}
          />
        </CardContent>
      </Card>
    </div>
  )
}
