import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { formatDate, formatDayAndMonth } from "@/lib/date"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import type { LastMessagePreview } from "@/features/kvintet/components/ActiveKvintetPage"
import { CommonTimeGrid } from "@/features/kvintet/components/CommonTimeGrid"
import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock } from "@/features/kvintet/components/home/InfoBlock"
import { InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"
import { OverviewHeading } from "@/features/kvintet/components/home/OverviewHeading"
import { SeatFaces } from "@/features/kvintet/components/home/SeatFaces"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"

type ActiveHomeProps = {
  kvintet: KvintetDetails
  firstName?: string
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
  currentUserId: string | undefined
  /** The newest message, poll or confirmed date (see `lastMessagePreview` in the chat). */
  lastMessage: LastMessagePreview | undefined
  unreadCount: number
}

/** Home once your kvintet is active (Figma "your kvintet is active", M4): the chat first. */
export function ActiveHome({
  kvintet,
  firstName,
  ownSeed,
  currentUserId,
  lastMessage,
  unreadCount,
}: ActiveHomeProps) {
  const { t } = useTranslation()
  // A system line (the confirmed date of a poll) has no author.
  const author =
    lastMessage && !lastMessage.isSystem
      ? lastMessage.authorId === currentUserId
        ? t("chat.you")
        : (lastMessage.authorName ?? t("chat.deletedMember"))
      : ""

  return (
    <div className="flex flex-col gap-7">
      <OverviewHeading
        firstName={firstName}
        subtitle={t("overview.active.waitingSubtitle")}
      />
      <HomeHero
        eyebrow={t("overview.hero.eyebrowActive")}
        title={kvintet.title}
        actions={
          <>
            <Button asChild>
              <Link to={ROUTES.kvintet}>{t("overview.hero.openKvintet")}</Link>
            </Button>
            <Button
              variant="outline"
              asChild
            >
              <Link to={ROUTES.kvintetMessages}>
                {unreadCount > 0
                  ? t("overview.active.openChatUnread", { count: unreadCount })
                  : t("overview.active.openChat")}
              </Link>
            </Button>
          </>
        }
        media={
          <KvintetCover
            cover={kvintet.cover}
            members={youFirst(kvintet.members).map((member, index) =>
              seatSeed(kvintet, member, index, ownSeed),
            )}
            motion="always"
            className="h-52 w-full md:h-full md:min-h-72"
          />
        }
      >
        <p className="line-clamp-4 text-compact wrap-anywhere text-muted-foreground">
          {!lastMessage
            ? t("overview.hero.activeTextEmpty")
            : lastMessage.isSystem
              ? lastMessage.body
              : t("overview.hero.activeText", { author, body: lastMessage.body })}
          {unreadCount > 0 ? ` ${t("overview.hero.unreadSentence", { count: unreadCount })}` : ""}
        </p>
      </HomeHero>
      <InfoBlocks>
        <InfoBlock title={t("overview.blocks.lastMessage")}>
          {lastMessage ? (
            <>
              <div className="flex flex-col gap-1 rounded-md bg-secondary p-3">
                {author ? <p className="text-small font-medium text-foreground">{author}</p> : null}
                <p className="line-clamp-2 text-small wrap-anywhere text-muted-foreground">
                  {lastMessage.body}
                </p>
              </div>
              <p>
                {unreadCount > 0
                  ? t("overview.blocks.lastMessageMeta", {
                      count: unreadCount,
                      when: formatDate(new Date(lastMessage.createdAt)),
                    })
                  : formatDate(new Date(lastMessage.createdAt))}
              </p>
            </>
          ) : (
            <p>{t("overview.active.noMessages")}</p>
          )}
        </InfoBlock>
        {kvintet.commonPreferences ? (
          <InfoBlock title={t("overview.blocks.commonTime")}>
            <CommonTimeGrid
              prefs={kvintet.commonPreferences}
              peopleCount={kvintet.members.length}
              hasHeader={false}
            />
          </InfoBlock>
        ) : null}
        <InfoBlock title={t("overview.blocks.members")}>
          <SeatFaces
            kvintet={kvintet}
            ownSeed={ownSeed}
          />
          <p>
            {t("overview.blocks.membersSince", {
              count: kvintet.members.length,
              date: formatDayAndMonth(kvintet.activatedAt ?? kvintet.createdAt),
            })}
          </p>
        </InfoBlock>
      </InfoBlocks>
    </div>
  )
}
