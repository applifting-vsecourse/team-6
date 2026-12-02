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
import { FeedKvintetCover } from "@/features/kvintet/components/KvintetCover"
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

/** A topic the member teaches (accent) or wants to learn (outline), as in Figma K2. */
const chipClass = (isTeach: boolean) =>
  cn(
    "rounded-full border px-3 py-1.5 text-small wrap-anywhere",
    isTeach
      ? "border-highlight bg-highlight-soft text-highlight"
      : "border-border bg-card text-foreground",
  )

/**
 * The details view of a kvintet (Figma K2, M8c): the card is a teaser, this is where the whole
 * title and description, when and where, why it fits and who is in (role, what each teaches and
 * wants to learn) are read, and where joining happens. A dialog on a desktop, a bottom sheet on a
 * phone. Members stay anonymous: grey faces, no names.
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
  const topics = (slugs: string[]) => slugs.map((slug) => label("tags", slug))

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
        // Only the body scrolls; the handle and the footer with Join stay put (Figma M4c, M4d).
        className="grid-cols-1 grid-rows-[minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 max-sm:grid-rows-[auto_minmax(0,1fr)_auto] max-sm:gap-0 max-sm:overflow-hidden max-sm:p-0 sm:max-h-[calc(100dvh-4rem)] sm:max-w-4xl sm:gap-0 sm:p-0"
      >
        <div className="grid min-h-0 grid-cols-1 content-start gap-6 overflow-y-auto overscroll-contain max-sm:px-4 max-sm:pt-3 max-sm:pb-4 sm:grid-cols-2 sm:gap-8 sm:p-8">
          <div className="flex min-w-0 flex-col gap-4">
            <FeedKvintetCover
              kvintet={kvintet}
              motion="hover"
              className="h-36 rounded-md sm:h-40"
            />

            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {kvintet.categories.map((slug) => (
                  <span
                    key={slug}
                    className="rounded-full border border-border bg-card px-4 py-1.5 text-small text-foreground"
                  >
                    {label("categories", slug)}
                  </span>
                ))}
              </div>
              <span className={cn(metaLabel, "shrink-0 pt-2.5")}>
                {t("kvintet.details.seats", {
                  filled: formatNumber(kvintet.members.length),
                  total: formatNumber(kvintet.capacity),
                })}
              </span>
            </div>

            <DialogHeader className="gap-3 text-left">
              {/* The whole title, wrapping even for one very long word. */}
              <DialogTitle className="text-h3 font-semibold wrap-anywhere sm:text-h2">
                {kvintet.title}
              </DialogTitle>
              <DialogDescription className="text-compact wrap-anywhere whitespace-pre-line text-body sm:text-lead">
                {kvintet.description}
              </DialogDescription>
            </DialogHeader>

            <section className="flex flex-col gap-1">
              <h3 className={metaLabel}>{t("kvintet.details.whenWhere")}</h3>
              <p className="text-compact text-foreground">
                {formatSharedPreferences(kvintet, t) || "—"}
              </p>
            </section>

            {kvintet.reasons.length ? (
              <section className="flex flex-col gap-2">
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

          <section className="flex min-w-0 flex-col gap-3">
            <h3 className={metaLabel}>{t("kvintet.details.whoIsIn")}</h3>
            {/* The feed never carries a name, so the faces are grey and seeded by the seat. */}
            <ul className="flex flex-col divide-y divide-border">
              {kvintet.members.map((member, index) => (
                <li
                  key={index}
                  className="flex gap-3 py-4 first:pt-1"
                >
                  <AnonymousBlobatar
                    seed={`${kvintet.id}-seat-${index}`}
                    motion="hover"
                    className="size-8 shrink-0"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <p className="text-compact font-semibold wrap-anywhere text-foreground">
                      {member.position ? roleLabel(member.position, label) : t("kvintet.member")}
                    </p>
                    {member.teach.length ? (
                      <div className="flex flex-col gap-1.5">
                        <p className={metaLabel}>{t("kvintet.details.teaches")}</p>
                        <ul className="flex flex-wrap gap-2">
                          {topics(member.teach).map((topic) => (
                            <li
                              key={topic}
                              className={chipClass(true)}
                            >
                              {topic}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {member.learn.length ? (
                      <div className="flex flex-col gap-1.5">
                        <p className={metaLabel}>{t("kvintet.details.wantsToLearn")}</p>
                        <ul className="flex flex-wrap gap-2">
                          {topics(member.learn).map((topic) => (
                            <li
                              key={topic}
                              className={chipClass(false)}
                            >
                              {topic}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
            {freeSeats ? (
              <div className="flex items-center gap-2 border-t border-border pt-4">
                {Array.from({ length: freeSeats }, (_, index) => (
                  <span
                    key={index}
                    className="grid size-8 shrink-0 place-items-center"
                  >
                    <FreeSeat className="size-7" />
                  </span>
                ))}
                <span className="ml-1 text-compact text-muted-foreground">
                  {t("kvintet.freeSeats", { count: freeSeats })}
                </span>
              </div>
            ) : null}
          </section>
        </div>

        <DialogFooter className="border-t border-border max-sm:px-4 max-sm:pt-3 max-sm:pb-7 sm:items-center sm:px-8 sm:py-5">
          <DialogClose asChild>
            <Button
              variant="ghost"
              className="h-11"
            >
              {t("common.close")}
            </Button>
          </DialogClose>
          <Button
            className="h-11"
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
