import {
  createFileRoute,
  Link,
  notFound,
  Outlet,
  useMatchRoute,
} from '@tanstack/react-router'

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '~/components/ui/empty'
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from '~/components/ui/resizable'
import { ScrollArea } from '~/components/ui/scroll-area'
import { Separator } from '~/components/ui/separator'
import { EntrySummaryCard } from '~/features/entries/components/summary-card'
import { getEntriesByContext } from '~/features/entries/data'
import {
  entryContextSchema,
  getEntryContextTitle,
} from '~/features/entries/lib/entry-context'
import { useIsMobile } from '~/hooks/use-mobile'

export const Route = createFileRoute(
  '/_authed/entries/by/$contextType/$contextId',
)({
  // Before any loaders, so that the entry routes don't load with an invalid context either
  beforeLoad: ({ params }) => {
    if (!entryContextSchema.safeParse(params).success) throw notFound()
  },
  loader: ({ params: { contextType, contextId } }) =>
    getEntriesByContext({ data: { contextType, contextId } }),
  component: RouteComponent,
})

function RouteComponent() {
  const { contextType, contextId } = Route.useParams()
  const matchRoute = useMatchRoute()
  const entries = Route.useLoaderData()
  const isMobile = useIsMobile()

  const isEntrySelected = !!matchRoute({
    to: '/entries/by/$contextType/$contextId/$entryId',
    fuzzy: true,
  })

  // TODO: figure something else out for this - it means that the main component below is re-rendered
  // when an entry is closed, which loses the scroll position
  if (isEntrySelected && isMobile) {
    return <Outlet />
  }

  return (
    <ResizablePanelGroup
      orientation="horizontal"
      className="bg-muted/80 top-(--header-height) h-[calc(100svh-var(--header-height))]!"
    >
      <ResizablePanel defaultSize="40" minSize="20" className="h-full">
        <ScrollArea className="h-full">
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col gap-4 p-4">
            <div className="relative my-2 flex items-center justify-center overflow-hidden">
              <Separator />
              <span className="text-muted-foreground shrink-0 px-2 font-bold">
                {getEntryContextTitle({ contextType, contextId })}
              </span>
              <Separator />
            </div>
            {entries.length === 0 && (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No entries</EmptyTitle>
                  <EmptyDescription>
                    There are no entries for this {contextType}.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {entries.map((entry) => (
              <Link
                key={entry.id}
                to="/entries/by/$contextType/$contextId/$entryId"
                params={{
                  contextType,
                  contextId,
                  entryId: entry.uuid,
                }}
                className="group"
                resetScroll={false}
              >
                <EntrySummaryCard entry={entry} />
              </Link>
            ))}
          </div>
        </ScrollArea>
      </ResizablePanel>
      {isEntrySelected && (
        <>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize="60" minSize="20">
            <Outlet />
          </ResizablePanel>
        </>
      )}
    </ResizablePanelGroup>
  )
}
