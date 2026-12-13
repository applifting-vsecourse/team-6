import { useEffect, useMemo, useState } from "react"
import { createFileRoute, Link, redirect, useNavigate, useSearch } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { ROUTES } from "@/app/routes"
import { AuthLayout } from "@/components/AuthLayout"
import { MascotBubbleSlot } from "@/components/Mascot/MascotBubbleSlot"
import { useMascotStage } from "@/components/Mascot/MascotContext"
import { Seo } from "@/components/Seo"

import { authSessionQueryOptions } from "@/features/auth/api/authSessionQueryOptions"
import { AppHeader } from "@/features/auth/components/AppHeader"
import { SignUpForm } from "@/features/auth/components/SignUpForm"
import { SignUpPreview } from "@/features/auth/components/SignUpPreview"
import { useSignUp } from "@/features/auth/hooks/useSignUp"
import { TrialInviteNotice } from "@/features/billing/components/TrialInviteNotice"

// `invite`: a trial link from the team (#256), `/signup?invite=<code>`.
const signUpSearchParamsSchema = z.object({
  invite: z.string().optional(),
})

export const Route = createFileRoute("/signup")({
  component: SignUpPage,
  validateSearch: signUpSearchParamsSchema,
  loader: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(authSessionQueryOptions())
    if (!session) return
    throw redirect({ to: ROUTES.overview })
  },
})

// The mascot swaps faces as the username settles, not on every key press.
const AVATAR_DEBOUNCE_MS = 250

function SignUpPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { invite } = useSearch({ from: "/signup" })
  const signUp = useSignUp()
  const [username, setUsername] = useState("")
  const [isPasswordFocused, setIsPasswordFocused] = useState(false)
  // BetterAuth stores usernames lowercase, and the avatar is seeded from the stored value.
  const [seed, setSeed] = useState<string | undefined>(undefined)

  useEffect(() => {
    const timer = setTimeout(
      () => setSeed(username.trim().toLowerCase() || undefined),
      AVATAR_DEBOUNCE_MS,
    )
    return () => clearTimeout(timer)
  }, [username])

  const stage = useMemo(
    () => ({
      anchorId: "signup-avatar",
      seed,
      // Nobody should see a password, not even the avatar.
      isEyesClosed: isPasswordFocused,
      bubble: { text: t("auth.mascot.avatar"), slotId: "signup-bubble" },
    }),
    [seed, isPasswordFocused, t],
  )
  useMascotStage(stage)

  const handleSubmit = async (values: {
    email: string
    name: string
    username: string
    password: string
    acceptCodeOfConduct: boolean
  }) => {
    await signUp.mutateAsync({
      email: values.email,
      password: values.password,
      name: values.name,
      username: values.username,
      acceptCodeOfConduct: values.acceptCodeOfConduct,
      inviteCode: invite,
    })
    await navigate({ to: ROUTES.onboarding })
  }

  return (
    <>
      <Seo title={t("auth.signUp")} />
      <AuthLayout
        header={<AppHeader />}
        title={t("auth.signUpTitle")}
        description={t("auth.signUpDescription")}
        titleAccessory={
          <SignUpPreview
            username={username}
            variant="inline"
          />
        }
        belowTitle={
          <MascotBubbleSlot
            id="signup-bubble"
            className="min-h-20 w-full"
          />
        }
        aside={
          <SignUpPreview
            username={username}
            variant="panel"
          />
        }
        footer={
          <>
            {t("auth.haveAccount")}{" "}
            <Link
              to={ROUTES.login}
              className="text-foreground underline underline-offset-4"
            >
              {t("auth.signIn")}
            </Link>
          </>
        }
      >
        {invite ? (
          <div className="mb-5">
            <TrialInviteNotice code={invite} />
          </div>
        ) : null}
        <SignUpForm
          isLoading={signUp.isPending}
          onUsernameChange={setUsername}
          onPasswordFocusChange={setIsPasswordFocused}
          onSubmit={handleSubmit}
        />
      </AuthLayout>
    </>
  )
}
