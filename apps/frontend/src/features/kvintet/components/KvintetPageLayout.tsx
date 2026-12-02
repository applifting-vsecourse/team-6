import { useId, useState, type ReactNode } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Seo } from "@/components/Seo"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatDayAndMonth, formatNumber } from "@/lib/date"
import { useMediaQuery } from "@/lib/useMediaQuery"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { ClampedText } from "@/features/kvintet/components/ClampedText"
import { CommonTimeGrid } from "@/features/kvintet/components/CommonTimeGrid"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDescription } from "@/features/kvintet/components/KvintetDescription"
import { LeaveKvintetDialog } from "@/features/kvintet/components/LeaveKvintetDialog"
import { MemberRows } from "@/features/kvintet/components/MemberRows"
import { useLeftKvintet } from "@/features/kvintet/hooks/useLeftKvintet"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"

export const META_LABEL = "font-mono text-meta tracking-meta text-muted-foreground uppercase"

// `bg-highlight-soft!`: the kit's own `dark:` classes would otherwise win in the dark theme.
const TAB_CLASS =
  "h-9 cursor-pointer text-small data-[state=active]:bg-highlight-soft! data-[state=active]:font-semibold data-[state=active]:text-highlight!"

type KvintetPageLayoutProps = {
  kvintet: KvintetDetails
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
  /** The first block beside the members: the vote while forming, the chat once active. */
  status: ReactNode
  /** Blocks under the common time. */
  children?: ReactNode
  /** The common time may still change: too few people to vote. */
  isCommonTimeSoFar?: boolean
}

/**
 * Your kvintet (Figma KP1, KP2, MKP1, MKP2): the cover and members on the left, what to do on the
 * right; on a phone the cover, then the tabs Overview and Members. Leaving lives here.
 */
export function KvintetPageLayout({
  kvintet,
  ownSeed,
  status,
  children,
  isCommonTimeSoFar = false,
}: KvintetPageLayoutProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const myKvintet = useMyKvintet()
  const { remember } = useLeftKvintet()
  const isWide = useMediaQuery("(min-width: 768px)")
  const titleId = useId()
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)
  const isActive = kvintet.status === "ACTIVE"
  const count = kvintet.members.length

  // Home says "You left ..." once, so the title travels with the user.
  const handleLeave = () => {
    const title = kvintet.title
    myKvintet.leave(undefined, {
      onSuccess: () => {
        remember(title)
        setIsLeaveDialogOpen(false)
        void navigate({ to: ROUTES.overview })
      },
    })
  }

  const hero = (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <KvintetCover
        cover={kvintet.cover}
        members={youFirst(kvintet.members).map((member, index) =>
          seatSeed(kvintet, member, index, ownSeed),
        )}
        motion="always"
        className="aspect-8/5 w-full"
      />
      <div className="flex flex-col gap-2.5 p-5 lg:px-7">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className={META_LABEL}>{t("kvintet.page.eyebrow")}</p>
            <h1
              id={titleId}
              className="text-h2 font-semibold text-foreground md:text-h1"
            >
              <ClampedText
                text={kvintet.title}
                clamp="line-clamp-3 md:line-clamp-2"
              />
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 lg:flex-col lg:items-end lg:gap-1.5">
            {isActive ? (
              <p className="text-compact text-muted-foreground">
                {t("kvintet.page.peopleSince", {
                  count,
                  date: formatDayAndMonth(kvintet.activatedAt ?? kvintet.createdAt),
                })}
              </p>
            ) : (
              <>
                <p className="rounded-full border border-highlight bg-highlight-soft px-3 py-1.5 text-small text-highlight">
                  {t("kvintet.page.forming")}
                </p>
                <p className="text-compact text-muted-foreground">
                  {t("kvintet.page.seats", {
                    seats: formatNumber(count),
                    capacity: formatNumber(kvintet.capacity),
                  })}
                </p>
              </>
            )}
          </div>
        </div>
        {kvintet.description ? <KvintetDescription text={kvintet.description} /> : null}
      </div>
    </section>
  )

  const members = (
    <section className="rounded-lg border border-border bg-card px-5 py-5 md:px-6">
      <div className="flex flex-col gap-0.5 pb-2.5">
        <h2 className="text-h3 font-semibold text-foreground">
          {isActive ? t("overview.active.membersHeading") : t("overview.forming.whoTitle")}
        </h2>
        {isActive ? null : (
          <p className="text-small text-muted-foreground">{t("overview.forming.whoSubtitle")}</p>
        )}
      </div>
      <MemberRows
        kvintet={kvintet}
        ownSeed={ownSeed}
      />
    </section>
  )

  const overview = (
    <>
      {status}
      {kvintet.commonPreferences ? (
        <div className="rounded-lg border border-border bg-card px-5 py-5 md:px-6">
          <CommonTimeGrid
            prefs={kvintet.commonPreferences}
            peopleCount={count}
            isSoFar={isCommonTimeSoFar}
          />
        </div>
      ) : null}
      {children}
    </>
  )

  const leave = (
    <div className="flex flex-col items-start gap-0.5 pt-2">
      <Button
        variant="ghost"
        className="text-destructive hover:text-destructive"
        onClick={() => setIsLeaveDialogOpen(true)}
      >
        {t("overview.forming.leaveKvintet")}
      </Button>
      {/* Nobody carries on when you are the only one; the dialog says what happens then. */}
      {count > 1 ? (
        <p className="text-small text-muted-foreground">{t("overview.active.leaveHint")}</p>
      ) : null}
    </div>
  )

  return (
    <>
      <Seo title={t("overview.title")} />
      <div className="w-full px-4 text-foreground">
        <div className="mx-auto w-full max-w-300 pt-4 pb-10 md:pt-12 md:pb-14">
          {isWide ? (
            <div className="grid grid-cols-[minmax(0,14fr)_minmax(0,15fr)] items-start gap-6 lg:gap-10">
              <div className="flex min-w-0 flex-col gap-6">
                {hero}
                {members}
              </div>
              <div className="flex min-w-0 flex-col gap-5">
                {overview}
                {leave}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {hero}
              <Tabs
                defaultValue="overview"
                className="gap-4"
              >
                <TabsList className="w-full rounded-lg border border-border bg-card p-1 group-data-[orientation=horizontal]/tabs:h-11">
                  <TabsTrigger
                    value="overview"
                    className={TAB_CLASS}
                  >
                    {t("kvintet.page.overviewTab")}
                  </TabsTrigger>
                  <TabsTrigger
                    value="members"
                    className={TAB_CLASS}
                  >
                    {t("kvintet.page.membersTab", { count: formatNumber(count) })}
                  </TabsTrigger>
                </TabsList>
                <TabsContent
                  value="overview"
                  className="flex flex-col gap-4"
                >
                  {overview}
                </TabsContent>
                <TabsContent value="members">{members}</TabsContent>
              </Tabs>
              {leave}
            </div>
          )}
        </div>
      </div>
      <LeaveKvintetDialog
        isOpen={isLeaveDialogOpen}
        onOpenChange={setIsLeaveDialogOpen}
        onConfirm={handleLeave}
        isLeaving={myKvintet.isLeaving}
        isActiveKvintet={isActive}
        isLastMember={count === 1}
      />
    </>
  )
}
