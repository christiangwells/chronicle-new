import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, useRouter } from '@tanstack/react-router'
import { ChevronRightIcon, LightbulbIcon, PlusIcon } from 'lucide-react'
import { Fragment, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '~/components/ui/button'
import { Card, CardContent } from '~/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '~/components/ui/collapsible'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '~/components/ui/empty'
import { Separator } from '~/components/ui/separator'
import { PromptDialog } from '~/features/prompts/components/prompt-dialog'
import { PromptRow } from '~/features/prompts/components/prompt-row'
import { createPrompt } from '~/features/prompts/data/create'
import { deletePrompt } from '~/features/prompts/data/delete'
import { getPrompts } from '~/features/prompts/data/get-prompts'
import { setPromptArchived } from '~/features/prompts/data/set-archived'
import { updatePrompt } from '~/features/prompts/data/update'
import type { PromptInput } from '~/features/prompts/lib'
import type { PromptWithCount } from '~/features/prompts/types'
import { useDisclosure } from '~/hooks/use-disclosure'

export const Route = createFileRoute('/_authed/prompts')({
  loader: () => getPrompts(),
  component: RouteComponent,
})

function RouteComponent() {
  const prompts = Route.useLoaderData()
  const router = useRouter()
  const queryClient = useQueryClient()
  const dialog = useDisclosure()
  // Kept after the dialog closes, so that it doesn't change while animating out
  const [editedPrompt, setEditedPrompt] = useState<PromptWithCount>()

  const activePrompts = prompts.filter(({ archivedAt }) => !archivedAt)
  const archivedPrompts = prompts.filter(({ archivedAt }) => archivedAt)

  const invalidate = () =>
    Promise.all([
      router.invalidate(),
      queryClient.invalidateQueries({ queryKey: ['prompts'] }),
    ])

  const openDialog = (prompt?: PromptWithCount) => {
    setEditedPrompt(prompt)
    dialog.open()
  }

  const onSubmit = async (input: PromptInput) => {
    if (editedPrompt) {
      await updatePrompt({ data: { id: editedPrompt.id, input } })
    } else {
      await createPrompt({ data: { input } })
    }
    await invalidate()
  }

  const onSetArchived = async (id: number, archived: boolean) => {
    try {
      await setPromptArchived({ data: { id, archived } })
    } catch {
      toast.error(`Couldn't ${archived ? 'archive' : 'restore'} the prompt`)
    }
    await invalidate()
  }

  const onDelete = async (id: number) => {
    try {
      await deletePrompt({ data: { id } })
    } catch {
      toast.error("Couldn't delete the prompt")
    }
    await invalidate()
  }

  const renderPrompts = (items: PromptWithCount[]) => (
    <Card className="py-2">
      <CardContent className="gap-0">
        {items.map((prompt, index) => (
          <Fragment key={prompt.id}>
            {index > 0 && <Separator />}
            <PromptRow
              prompt={prompt}
              onEdit={() => openDialog(prompt)}
              onSetArchived={(archived) =>
                void onSetArchived(prompt.id, archived)
              }
              onDelete={() => void onDelete(prompt.id)}
            />
          </Fragment>
        ))}
      </CardContent>
    </Card>
  )

  return (
    <main className="bg-muted/40 flex-1">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 lg:p-8">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Prompts</h1>
          <Button size="sm" onClick={() => openDialog()}>
            <PlusIcon data-icon="inline-start" />
            New prompt
          </Button>
        </div>

        {activePrompts.length > 0 ? (
          renderPrompts(activePrompts)
        ) : (
          <Card>
            <CardContent>
              <Empty className="p-0 md:p-0">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <LightbulbIcon />
                  </EmptyMedia>
                  <EmptyTitle>
                    {prompts.length === 0
                      ? 'No prompts yet'
                      : 'No active prompts'}
                  </EmptyTitle>
                  <EmptyDescription>
                    Add questions or suggestions to choose from when you write
                    an entry.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </CardContent>
          </Card>
        )}

        {archivedPrompts.length > 0 && (
          <Collapsible className="flex flex-col gap-2">
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="group self-start">
                <ChevronRightIcon
                  data-icon="inline-start"
                  className="transition-transform group-data-[state=open]:rotate-90"
                />
                Archived ({archivedPrompts.length})
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              {renderPrompts(archivedPrompts)}
            </CollapsibleContent>
          </Collapsible>
        )}
      </div>

      <PromptDialog
        prompt={editedPrompt}
        prompts={prompts}
        open={dialog.opened}
        onOpenChange={dialog.toggle}
        onSubmit={onSubmit}
      />
    </main>
  )
}
