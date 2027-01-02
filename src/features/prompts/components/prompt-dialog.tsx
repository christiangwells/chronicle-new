import { useForm } from '@tanstack/react-form'
import type React from 'react'
import { toast } from 'sonner'

import { Button, SubmitButton } from '~/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '~/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { Textarea } from '~/components/ui/textarea'
import {
  isPromptNameTaken,
  type PromptInput,
  promptSchema,
} from '~/features/prompts/lib'
import type { PromptWithCount } from '~/features/prompts/types'

interface PromptDialogProps {
  /** The prompt to edit, or nothing to add one */
  prompt?: PromptWithCount
  /** All of the user's prompts, to check that the name is unique */
  prompts: PromptWithCount[]
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (input: PromptInput) => Promise<void>
}

export const PromptDialog: React.FC<PromptDialogProps> = ({
  open,
  onOpenChange,
  ...props
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {props.prompt ? 'Edit prompt' : 'New prompt'}
          </DialogTitle>
          <DialogDescription>
            A question or suggestion to write entries in response to.
          </DialogDescription>
        </DialogHeader>
        {/* Only mounted while open, so it starts fresh each time */}
        <PromptForm {...props} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}

const PromptForm: React.FC<
  Pick<PromptDialogProps, 'prompt' | 'prompts' | 'onSubmit'> & {
    onSaved: () => void
  }
> = ({ prompt, prompts, onSubmit, onSaved }) => {
  const form = useForm({
    defaultValues: { name: prompt?.name ?? '', body: prompt?.body ?? '' },
    validators: {
      onSubmit: promptSchema.refine(
        ({ name }) => !isPromptNameTaken(prompts, name, prompt?.id),
        { path: ['name'], error: 'Another prompt already has this name' },
      ),
    },
    onSubmit: async ({ value }) => {
      try {
        await onSubmit(promptSchema.parse(value))
        onSaved()
      } catch {
        toast.error("Couldn't save the prompt")
      }
    },
  })
  const entryCount = prompt?.entryCount ?? 0

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        event.stopPropagation()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="name">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Name (optional)</FieldLabel>
                <Input
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  aria-invalid={isInvalid}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )
          }}
        </form.Field>
        <form.Field name="body">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Prompt</FieldLabel>
                <Textarea
                  id={field.name}
                  name={field.name}
                  value={field.state.value}
                  aria-invalid={isInvalid}
                  className="max-h-80 min-h-24"
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                />
                {entryCount > 0 && (
                  <FieldDescription>
                    {entryCount === 1
                      ? 'Used by 1 entry, which will show the new wording.'
                      : `Used by ${entryCount} entries, which will show the new wording.`}
                  </FieldDescription>
                )}
                <FieldError errors={field.state.meta.errors} />
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="secondary">
            Cancel
          </Button>
        </DialogClose>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <SubmitButton isSubmitting={isSubmitting}>Save</SubmitButton>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  )
}
