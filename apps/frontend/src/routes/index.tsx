import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { SiteHeader } from "@/app/SiteHeader"
import { CoreIdeaAnimation } from "@/components/CoreIdeaAnimation/CoreIdeaAnimation"
import { useMascotAnchor, useMascotStage } from "@/components/Mascot/MascotContext"
import { PageLayout } from "@/components/PageLayout"
import { ProductVideo } from "@/components/ProductVideo/ProductVideo"
import { Seo } from "@/components/Seo"
import { Button } from "@/components/ui/button"
import { useScrolledPast } from "@/lib/useScrolledPast"

import { useSession } from "@/features/auth/hooks/useSession"
import { FormingStrip } from "@/features/kvintet/components/landing/FormingStrip"
import { useKvintetMembership } from "@/features/kvintet/hooks/useKvintetMembership"
import { useOnboardingState } from "@/features/profile/hooks/useOnboardingState"

export const Route = createFileRoute("/")({
  component: LandingPage,
})

// How long the greeting stays up where it cannot be hovered.
const GREETING_MS = 4000
const isTouchOnly = () => window.matchMedia?.("(hover: none)").matches ?? false
// The width where the buttons sit side by side (`md:flex-row`).
const isWide = () => window.matchMedia?.("(min-width: 768px)").matches ?? false

function LandingPage() {
  const { t } = useTranslation()
  const { user, isPending: isSessionPending } = useSession()
  const profile = useOnboardingState(user?.id)
  // The server only answers an onboarded person, and nobody else can be a member.
  const membership = useKvintetMembership(profile.isOnboarded)
  // Someone already in a kvintet, forming or started, is not shown others. Wait until that is
  // known, so the strip never flashes at them. (A query that is switched off stays pending.)
  const isKnownNonMember = profile.isOnboarded
    ? !membership.isPending && !membership.isMember
    : !profile.isLoading && !profile.isError
  const shouldShowStrip = !isSessionPending && (!user || isKnownNonMember)
  const [mascotAnchorRef] = useMascotAnchor("landing-cta")
  const { ref: heroButtonsRef, isPast: isHeroPast } = useScrolledPast()
  // The greeting would cover the sign-in button or the text above, so it speaks only while the
  // button or the mascot is pointed at (or focused), and never takes a click itself. A phone has
  // nothing to point with: there it speaks for a moment when the page opens and after a tap.
  const [isGreeting, setIsGreeting] = useState(isTouchOnly)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const hideSoon = () => {
    clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setIsGreeting(false), GREETING_MS)
  }
  useEffect(() => {
    if (isTouchOnly()) hideSoon()
    return () => clearTimeout(hideTimer.current)
  }, [])
  const onPointerEnter = (event: PointerEvent) => {
    setIsGreeting(true)
    // A finger "enters" with a tap and never leaves the way a mouse does.
    if (event.pointerType === "mouse") clearTimeout(hideTimer.current)
    else hideSoon()
  }
  const onPointerLeave = (event: PointerEvent) => {
    if (event.pointerType === "mouse") setIsGreeting(false)
  }
  // The yellow mascot greets visitors only; someone with an account has no use for it here.
  const stage = useMemo(
    () =>
      user
        ? null
        : {
            anchorId: "landing-cta",
            bubble: isGreeting
              ? {
                  text: t("landing.mascot.getStarted"),
                  // Above would cover the subtitle. Below is clear next to the buttons, but on a
                  // phone it would cover the stacked sign-in button, so there it stays above.
                  prefer: isWide() ? ("below" as const) : ("above" as const),
                }
              : undefined,
          },
    [user, isGreeting, t],
  )
  useMascotStage(stage)

  return (
    <>
      <Seo />
      <PageLayout header={<SiteHeader />}>
        <div className="px-4">
          <div className="mx-auto flex w-full max-w-300 flex-col gap-5 pt-7 pb-10 md:gap-18 md:pt-18 md:pb-22">
            <section className="flex flex-col gap-8 max-md:pb-9 xl:flex-row xl:items-center xl:justify-between xl:gap-14">
              <div className="flex flex-col items-start gap-8 md:gap-5.5 xl:w-125 xl:flex-none">
                <h1 className="flex flex-col gap-1 text-display-mobile font-bold md:text-display">
                  <span>{t("landing.heroTitle1")}</span>{" "}
                  <span>
                    {t("landing.heroTitle2")}{" "}
                    {/* The brand name, set like the wordmark (Figma A1 / M1). */}
                    <span className="font-brand font-semibold [font-variation-settings:'opsz'_14]">
                      Kvintet
                    </span>
                    .
                  </span>{" "}
                  <span className="text-h2 font-medium md:text-heading">
                    {t("landing.heroTitle3")}
                  </span>
                </h1>
                <p className="text-compact text-muted-foreground md:text-subheading md:leading-normal">
                  <span className="md:hidden">{t("landing.heroTextShort")}</span>
                  <span className="hidden md:inline">{t("landing.heroText")}</span>
                </p>
                {/* The call to action depends on who is asking: no point offering an
                  account to someone who already has one. */}
                <div
                  ref={heroButtonsRef}
                  className="flex w-full flex-col gap-2.5 md:w-auto md:flex-row md:gap-3"
                >
                  {user ? (
                    <Button asChild>
                      <Link to={ROUTES.overview}>{t("landing.goToOverview")}</Link>
                    </Button>
                  ) : (
                    <>
                      <div
                        className="relative"
                        onPointerEnter={onPointerEnter}
                        onPointerLeave={onPointerLeave}
                        onFocus={() => setIsGreeting(true)}
                        onBlur={() => setIsGreeting(false)}
                      >
                        <Button
                          asChild
                          className="w-full"
                        >
                          <Link to={ROUTES.signup}>{t("landing.createAccount")}</Link>
                        </Button>
                        {/* Where the mascot sits: on the corner of the button, like a sticker. */}
                        <span
                          ref={mascotAnchorRef}
                          aria-hidden
                          className="absolute -top-5 right-2 size-12 md:-right-5"
                        />
                      </div>
                      <Button
                        asChild
                        variant="outline"
                      >
                        <Link to={ROUTES.login}>{t("auth.signIn")}</Link>
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Decorative: the core idea in four scenes with clickable step tabs. Below the text
                on a phone and a narrow window; to its right, 640 px wide, on a wide one. */}
              <CoreIdeaAnimation className="xl:w-160 xl:flex-none" />
            </section>

            {shouldShowStrip ? <FormingStrip canJoin={Boolean(user)} /> : null}

            <section className="flex flex-col gap-3.5 md:gap-6">
              <h2 className="text-h2">{t("productVideo.heading")}</h2>
              <ProductVideo />
            </section>

            {/* Not on a phone: the pinned bar already offers the same button at the end. */}
            <section className="flex flex-col gap-4 max-md:hidden md:gap-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
                <div className="flex flex-col gap-1.5">
                  <h2 className="text-h3">{t("landing.ready.title")}</h2>
                  <p className="text-compact text-muted-foreground">{t("landing.ready.text")}</p>
                </div>
                <Button asChild>
                  {user ? (
                    <Link to={ROUTES.overview}>{t("landing.goToOverview")}</Link>
                  ) : (
                    <Link to={ROUTES.signup}>{t("landing.createAccount")}</Link>
                  )}
                </Button>
              </div>
              <p className="text-small text-muted-foreground">
                {t("landing.rules.text")}{" "}
                <Link
                  to={ROUTES.codeOfConduct}
                  className="text-foreground underline underline-offset-4"
                >
                  {t("landing.rules.link")}
                </Link>
              </p>
            </section>
          </div>
        </div>
        {isHeroPast ? <StickySignUp isSignedIn={Boolean(user)} /> : null}
      </PageLayout>
    </>
  )
}

/**
 * On a phone, once the hero's buttons have scrolled out (Figma M1b). Sticky rather than fixed, so
 * at the end of the page it comes to rest above the footer instead of covering it. It sticks above
 * the tab bar of an onboarded person.
 */
function StickySignUp({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="sticky bottom-[var(--tab-bar-h,0px)] z-30 flex items-center gap-3 border-t border-border bg-card px-4 pt-3 pb-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 motion-reduce:animate-none md:hidden">
      <p className="min-w-0 flex-1 text-compact font-medium">{t("landing.sticky.title")}</p>
      <Button asChild>
        {isSignedIn ? (
          <Link to={ROUTES.overview}>{t("landing.goToOverview")}</Link>
        ) : (
          <Link to={ROUTES.signup}>{t("landing.createAccount")}</Link>
        )}
      </Button>
    </div>
  )
}
