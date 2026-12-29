import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { GazeBlobatar } from "@/components/GazeBlobatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { applyFieldErrors } from "@/lib/errorMessage"
import { usePaywallInsteadOf } from "@/lib/paywall"
import { useMediaQuery } from "@/lib/useMediaQuery"

import { CategoryField } from "@/features/kvintet/components/CategoryField"
import { DescriptionField } from "@/features/kvintet/components/DescriptionField"
import { DiscardDraftDialog } from "@/features/kvintet/components/DiscardDraftDialog"
import { useStartKvintet } from "@/features/kvintet/hooks/useStartKvintet"
import {
  createStartKvintetSchema,
  startKvintetDefaults,
  type StartKvintetValues,
} from "@/features/kvintet/lib/startKvintetSchema"

type StartKvintetDialogProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** Seed of the signed-in person's blobatar; without it the dialog shows no avatar. */
  avatarSeed?: string
}

export function StartKvintetDialog({ isOpen, onOpenChange, avatarSeed }: StartKvintetDialogProps) {
  const { t } = useTranslation()
  // Same breakpoint as the bottom-sheet layout below (Tailwind `sm` = 40rem).
  const isPhone = useMediaQuery("(max-width: 39.99rem)")
  const schema = useMemo(() => createStartKvintetSchema(t), [t])
  const form = useForm<StartKvintetValues>({
    resolver: zodResolver(schema),
    defaultValues: startKvintetDefaults,
  })
  const start = useStartKvintet()
  const isBlocked = usePaywallInsteadOf(isOpen, onOpenChange)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [isDiscardOpen, setIsDiscardOpen] = useState(false)
  // Read while rendering: react-hook-form only tracks what is subscribed to.
  const { isDirty } = form.formState

  const discard = () => {
    form.reset()
    // Also drops a request still on its way, so its error cannot land in the next draft.
    start.reset()
    setErrorMessage(null)
    onOpenChange(false)
  }

  // Esc, a click outside or a swipe is easily an accident, so a draft is not thrown away without
  // asking. The Cancel button says what it does and closes at once.
  const handleOpenChange = (isNextOpen: boolean) => {
    if (isNextOpen) onOpenChange(true)
    else if (isDirty) setIsDiscardOpen(true)
    else discard()
  }

  const handleSubmit = (values: StartKvintetValues) => {
    setErrorMessage(null)
    start.mutate(
      {
        title: values.title,
        categorySlugs: values.categorySlugs,
        description: values.description,
      },
      { onError: (error) => setErrorMessage(applyFieldErrors(error, form)) },
    )
  }

  return (
    <Dialog
      open={isOpen && !isBlocked}
      onOpenChange={handleOpenChange}
    >
      {/* Below `sm` the dialog sits at the bottom like the mobile design's sheet. */}
      <DialogContent
        isBottomSheet
        showCloseButton={false}
        // On phones keep focus on the dialog itself: focusing the first input would pop the keyboard up on open.
        onOpenAutoFocus={(event) => {
          if (!isPhone) return
          event.preventDefault()
          if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus()
        }}
        className="gap-4.5 p-7 max-sm:gap-4 max-sm:p-4 max-sm:pt-0 sm:max-w-130 sm:rounded-lg"
      >
        <div className="flex items-center gap-3.5">
          {avatarSeed ? (
            // You are in colour; the grey faces are everyone you have not met yet.
            <GazeBlobatar
              name={avatarSeed}
              animate="always"
              className="size-11 shrink-0 max-sm:hidden"
            />
          ) : null}
          <DialogHeader className="gap-0.5 text-left">
            <DialogTitle className="text-subheading leading-tight font-semibold">
              {t("kvintet.dialog.title")}
            </DialogTitle>
            <DialogDescription className="text-small text-muted-foreground">
              {t("kvintet.dialog.description")}
            </DialogDescription>
          </DialogHeader>
        </div>

        <Form {...form}>
          <form
            noValidate
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex flex-col gap-4.5"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t("kvintet.dialog.topic")}</FormLabel>
                  <FormControl>
                    <Input
                      className="bg-card"
                      autoComplete="off"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>{t("kvintet.dialog.topicHint")}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <CategoryField control={form.control} />

            <DescriptionField control={form.control} />

            <p className="text-small text-muted-foreground">{t("kvintet.dialog.note")}</p>

            {errorMessage ? (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={discard}
              >
                {t("kvintet.dialog.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={start.isPending}
              >
                {start.isPending ? <Loader2 className="animate-spin" /> : null}
                {t("kvintet.dialog.submit")}
              </Button>
            </div>
          </form>
        </Form>

        {/* Inside the dialog, so that using it does not count as a click outside. */}
        <DiscardDraftDialog
          isOpen={isDiscardOpen}
          onOpenChange={setIsDiscardOpen}
          onDiscard={discard}
        />
      </DialogContent>
    </Dialog>
  )
}
