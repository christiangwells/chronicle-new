import { Link, useMatchRoute } from '@tanstack/react-router'
import dayjs from 'dayjs'
import { PencilIcon, XIcon } from 'lucide-react'
import type React from 'react'

import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { ScrollArea } from '~/components/ui/scroll-area'
import type { EntryWithPrompt } from '~/features/entries/types'
import { PromptBox } from '~/features/prompts/components/prompt-box'

export const ReadOnlyEntry: React.FC<{ entry: EntryWithPrompt }> = ({
  entry,
}) => {
  const closeRoute = useCloseRoute()
  const editRoute = useEditRoute()

  return (
    <div className="flex h-full flex-col gap-2">
      <div className="flex flex-row items-center">
        {closeRoute ? (
          <Button variant="secondary" size="icon-sm" asChild>
            <Link {...closeRoute}>
              <XIcon />
            </Link>
          </Button>
        ) : (
          <div className="size-8" />
        )}

        <p className="text-muted-foreground flex-1 text-center font-bold">
          {dayjs(entry.date).format('ddd, MMM D, YYYY, h:mm A')}
        </p>
        {editRoute ? (
          <Button variant="default" size="icon-sm" asChild>
            <Link {...editRoute}>
              <PencilIcon />
            </Link>
          </Button>
        ) : (
          <div className="size-8" />
        )}
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {entry.prompt && (
          <div className="mb-4">
            <PromptBox prompt={entry.prompt} />
          </div>
        )}
        <h5 className="mt-2 mb-4 font-bold">{entry.title}</h5>
        <div
          dangerouslySetInnerHTML={{ __html: entry.text }}
          className="text-card-foreground/70 space-y-2"
        />
      </ScrollArea>
      <div className="space-x-2">
        {entry.tags
          .sort((a, b) => a.text.localeCompare(b.text))
          .map((tag) => (
            <Badge key={tag.id} variant="inverted" className="uppercase">
              {tag.text}
            </Badge>
          ))}
      </div>
    </div>
  )
}

function useCloseRoute() {
  const matchRoute = useMatchRoute()
  const contextMatch = matchRoute({
    to: '/entries/by/$contextType/$contextId',
    fuzzy: true,
  })
  const searchMatch = matchRoute({
    to: '/entries/search/$entryId',
    fuzzy: true,
  })
  // TODO: standalone match when that's a route?

  if (contextMatch) {
    return {
      to: '/entries/by/$contextType/$contextId',
      params: contextMatch,
    } as const
  }

  if (searchMatch) {
    // Keep the search filters
    return { to: '/entries/search', search: true } as const
  }

  return null
}

function useEditRoute() {
  const matchRoute = useMatchRoute()
  const contextMatch = matchRoute({
    to: '/entries/by/$contextType/$contextId/$entryId',
    fuzzy: true,
  })
  const searchMatch = matchRoute({
    to: '/entries/search/$entryId',
    fuzzy: true,
  })
  // TODO: standalone match when that's a route?

  if (contextMatch) {
    return {
      to: '/entries/by/$contextType/$contextId/$entryId/edit',
      params: contextMatch,
    } as const
  }

  if (searchMatch) {
    return {
      to: '/entries/search/$entryId/edit',
      params: searchMatch,
      search: true,
    } as const
  }

  return null
}
