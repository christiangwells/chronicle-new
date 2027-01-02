import { Link } from '@tanstack/react-router'
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react'
import type React from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog'
import { Button } from '~/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '~/components/ui/tooltip'
import type { PromptWithCount } from '~/features/prompts/types'
import { useDisclosure } from '~/hooks/use-disclosure'
import { cn } from '~/lib/utils'

interface PromptRowProps {
  prompt: PromptWithCount
  onEdit: () => void
  onSetArchived: (archived: boolean) => void
  onDelete: () => void
}

export const PromptRow: React.FC<PromptRowProps> = ({
  prompt: { id, name, body, archivedAt, entryCount },
  onEdit,
  onSetArchived,
  onDelete,
}) => {
  const deleteDialog = useDisclosure()

  return (
    <div className="flex flex-col gap-3 py-4">
      <div className="flex flex-col gap-1">
        {name && <p className="font-medium break-words">{name}</p>}
        <p
          className={cn(
            'break-words whitespace-pre-line',
            name && 'text-muted-foreground',
          )}
        >
          {body}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {entryCount > 0 ? (
          <Button variant="link" size="sm" className="h-auto p-0" asChild>
            <Link to="/entries/search" search={{ prompt: id }}>
              {entryCount} {entryCount === 1 ? 'entry' : 'entries'}
            </Link>
          </Button>
        ) : (
          <span className="text-muted-foreground">No entries</span>
        )}
        <div className="ml-auto flex items-center gap-2">
          {!archivedAt && (
            <Button variant="secondary" size="sm" asChild>
              <Link to="/entries/new" search={{ prompt: id }}>
                Write
              </Link>
            </Button>
          )}
          <IconAction label="Edit" onClick={onEdit}>
            <PencilIcon />
          </IconAction>
          {archivedAt && (
            <IconAction label="Restore" onClick={() => onSetArchived(false)}>
              <ArchiveRestoreIcon />
            </IconAction>
          )}
          {entryCount === 0 ? (
            <IconAction label="Delete" onClick={deleteDialog.open}>
              <Trash2Icon />
            </IconAction>
          ) : (
            !archivedAt && (
              <IconAction label="Archive" onClick={() => onSetArchived(true)}>
                <ArchiveIcon />
              </IconAction>
            )
          )}
        </div>
      </div>
      <AlertDialog
        open={deleteDialog.opened}
        onOpenChange={deleteDialog.toggle}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this prompt?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onDelete}>
              Delete prompt
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const IconAction: React.FC<{
  label: string
  onClick: () => void
  children: React.ReactNode
}> = ({ label, onClick, children }) => (
  <Tooltip delayDuration={400}>
    <TooltipTrigger asChild>
      <Button
        variant="secondary"
        size="icon-sm"
        aria-label={label}
        onClick={onClick}
      >
        {children}
      </Button>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
)
