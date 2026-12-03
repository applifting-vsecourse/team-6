import type { TouchEvent } from "react"
import { Loader2 } from "lucide-react"
import { useTranslation } from "react-i18next"

import { AnonymousBlobatar, FreeSeat } from "@/components/AnonymousBlobatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { ClampedText } from "@/features/kvintet/components/ClampedText"
import { FeedKvintetCover } from "@/features/kvintet/components/KvintetCover"
import { MemberTags } from "@/features/kvintet/components/MemberTags"
import { describeReason } from "@/features/kvintet/lib/describeReason"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

type KvintetDetailsDialogProps = {
  kvintet: FeedKvintet
  isJoining: boolean
  isDisabled: boolean
  onJoin: (kvintetId: string) => void
  /** Classes for the button that opens it. */
  triggerClassName?: string
  /** "default" where the button is the main action of its block (the best match on Home). */
  triggerVariant?: "default" | "outline"
  /** Text of the button that opens it; "View" unless the card says otherwise. */
  triggerLabel?: string
}

const metaLabel = "font-mono text-meta tracking-meta text-muted-foreground uppercase"

// A downward drag in a scrolled body scrolls it back up; it must not pull the sheet closed.
const keepScrollGesture = (event: TouchEvent<HTMLElement>) => {
  if (event.currentTarget.scrollTop > 0) event.stopPropagation()
}

/**
 * The details view of a kvintet (Figma K2, M8c): the card is a teaser, this is where the whole
 * title and description, when and where, why it fits and who is in (role, what each teaches,
 * wants to learn and is interested in) are read, and where joining happens. A dialog on a desktop,
 * a bottom sheet on a phone. Members stay anonymous: grey faces, no names.
 */
export function KvintetDetailsDialog({
  kvintet,
  isJoining,
  isDisabled,
  onJoin,
  triggerClassName,
  triggerLabel,
  triggerVariant = "outline",
}: KvintetDetailsDialogProps) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const freeSeats = Math.max(kvintet.capacity - kvintet.members.length, 0)

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant={triggerVariant}
          data-details-trigger
          // Every card has one, so a screen reader needs the topic to tell them apart.
          aria-label={t("kvintet.viewNamed", { title: kvintet.title })}
          className={cn("h-11", triggerClassName)}
        >
          {triggerLabel ?? t("kvintet.view")}
        </Button>
      </DialogTrigger>
      <DialogContent
        isBottomSheet
        showCloseButton={false}
        // Focus the dialog itself: its first control sits far down the body and would scroll to it.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          ;(event.currentTarget as HTMLElement).focus()
        }}
        // Only the body scrolls; the handle and the footer with Join stay put.
        className="grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 max-sm:max-h-[calc(var(--vv-height,100dvh)*0.88)] max-sm:grid-rows-[auto_minmax(0,1fr)_auto] max-sm:gap-0 max-sm:overflow-hidden max-sm:p-0 max-sm:pt-2.5 sm:max-h-[calc(100dvh-3rem)] sm:max-w-[min(55rem,calc(100%-3rem))] sm:gap-0 sm:p-0"
      >
        <div
          onTouchStart={keepScrollGesture}
          className="grid min-h-0 grid-cols-1 content-start gap-3.5 overflow-y-auto overscroll-contain max-sm:px-4 max-sm:pt-3.5 max-sm:pb-4 sm:grid-cols-2 sm:gap-10 sm:px-8 sm:pt-8 sm:pb-7"
        >
          {/* A phone has one column, so its parts join the body's and "Why it fits" moves last. */}
          <div className="flex min-w-0 flex-col gap-3.5 max-sm:contents">
            <FeedKvintetCover
              kvintet={kvintet}
              motion="hover"
              className="h-42.5 shrink-0 rounded-lg"
            />

            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-wrap gap-2">
                {kvintet.categories.map((slug) => (
                  <span
                    key={slug}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-small text-foreground"
                  >
                    {label("categories", slug)}
                  </span>
                ))}
              </div>
              <span className={cn(metaLabel, "shrink-0 pt-2")}>
                {t("kvintet.details.seats", {
                  filled: formatNumber(kvintet.members.length),
                  total: formatNumber(kvintet.capacity),
                })}
              </span>
            </div>

            <DialogHeader className="min-w-0 gap-3.5 text-left">
              {/* The whole title, wrapping even for one very long word. */}
              <DialogTitle className="text-h2 font-semibold wrap-anywhere">
                {kvintet.title}
              </DialogTitle>
              <DialogDescription className="text-compact wrap-anywhere whitespace-pre-line text-muted-foreground">
                {kvintet.description}
              </DialogDescription>
            </DialogHeader>

            <section className="flex flex-col gap-1">
              <h3 className={metaLabel}>{t("kvintet.details.whenWhere")}</h3>
              <p className="text-compact text-foreground">
                {formatSharedPreferences(kvintet, t) || t("kvintet.preferences.nothingShared")}
              </p>
            </section>

            {kvintet.reasons.length ? (
              <section className="flex flex-col gap-2 max-sm:order-last">
                <h3 className={metaLabel}>{t("kvintet.details.whyFits")}</h3>
                <ul className="flex flex-wrap gap-2">
                  {kvintet.reasons.map((reason) => {
                    const text = describeReason(reason, t, label)
                    return (
                      <li
                        key={text}
                        className="rounded-full border border-highlight bg-highlight-soft px-3 py-1.5 text-small wrap-anywhere text-highlight"
                      >
                        {text}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ) : null}
          </div>

          <section className="flex min-w-0 flex-col">
            <h3 className={metaLabel}>{t("kvintet.details.whoIsIn")}</h3>
            {/* The feed never carries a name, so the faces are grey and seeded by the seat. */}
            <ul className="flex flex-col">
              {kvintet.members.map((member, index) => (
                <li
                  key={index}
                  className="flex gap-3 border-b border-border py-3.5"
                >
                  <AnonymousBlobatar
                    seed={`${kvintet.id}-seat-${index}`}
                    motion="hover"
                    className="size-11 shrink-0"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    {/* Up to twenty roles: two lines, tap for the rest. */}
                    <ClampedText
                      text={
                        member.position ? roleLabel(member.position, label) : t("kvintet.member")
                      }
                      clamp="line-clamp-2"
                      className="text-compact font-medium text-foreground"
                    />
                    <MemberTags member={member} />
                  </div>
                </li>
              ))}
            </ul>
            {freeSeats ? (
              <div className="flex items-center gap-3 pt-2.5">
                {Array.from({ length: freeSeats }, (_, index) => (
                  <FreeSeat key={index} />
                ))}
                <span className="text-small text-muted-foreground">
                  {t("kvintet.freeSeats", { count: freeSeats })}
                </span>
              </div>
            ) : null}
          </section>
        </div>

        <DialogFooter className="border-t border-border max-sm:px-4 max-sm:pt-3 max-sm:pb-6 sm:items-center sm:gap-3 sm:px-8 sm:py-4">
          <DialogClose asChild>
            <Button
              variant="ghost"
              className="h-11 sm:px-6"
            >
              {t("common.close")}
            </Button>
          </DialogClose>
          <Button
            className="h-11 sm:px-6"
            disabled={isJoining || isDisabled}
            onClick={() => onJoin(kvintet.id)}
          >
            {isJoining ? <Loader2 className="animate-spin" /> : null}
            {t("kvintet.details.join")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
