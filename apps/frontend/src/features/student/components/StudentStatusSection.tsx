import { useMemo, useRef, useState, type ReactNode, type RefObject } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { StatusCard, type StatusPill } from "@/components/StatusCard"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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
import { Skeleton } from "@/components/ui/skeleton"
import { formatCalendarDate } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { studentStatusQueryOptions } from "@/features/student/api/studentApi"
import { StudentCodeDialog } from "@/features/student/components/StudentCodeDialog"
import { useRequestStudentCode } from "@/features/student/hooks/useStudentVerification"

const TEXT = "text-compact text-muted-foreground"

const createEmailSchema = (t: TFunction) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, t("student.validation.emailRequired"))
      .email(t("student.validation.emailInvalid")),
  })

type EmailStepProps = {
  emailRef: RefObject<HTMLInputElement | null>
  onSent: (email: string) => void
  /** The way back to a code that was already sent; left out before the first one. */
  enterCode: ReactNode
}

function EmailStep({ emailRef, onSent, enterCode }: EmailStepProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createEmailSchema(t), [t])
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  })
  const request = useRequestStudentCode()

  const submit = form.handleSubmit(({ email }) =>
    request.mutate(email, { onSuccess: () => onSent(email) }),
  )

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={submit}
        className="flex w-full flex-col gap-3"
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel>{t("student.email")}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder={t("student.emailPlaceholder")}
                  // 16px on a phone (Figma: 15px): iOS zooms in on a smaller field.
                  className="h-11.5 px-3.5 md:text-compact"
                  {...field}
                  ref={(input) => {
                    field.ref(input)
                    emailRef.current = input
                  }}
                />
              </FormControl>
              <FormDescription className="text-small">{t("student.privacy")}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {request.isError ? (
          <Alert variant="destructive">
            <AlertDescription>{getErrorMessage(request.error)}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="outline"
            disabled={request.isPending}
            className="h-11"
          >
            {request.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {t("student.sendCode")}
          </Button>
          {enterCode}
        </div>
      </form>
    </Form>
  )
}

/**
 * Student status on the profile page (story #257): students of Czech universities use Kvintet
 * for free once they confirm a university e-mail. The server decides; this only shows and asks.
 */
export function StudentStatusSection({ avatarSeed }: { avatarSeed: string }) {
  const { t } = useTranslation()
  const status = useQuery(studentStatusQueryOptions())
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [isCodeOpen, setIsCodeOpen] = useState(false)
  const isChangingEmail = useRef(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const enterCodeRef = useRef<HTMLButtonElement>(null)
  const until = status.data?.verifiedUntil ? formatCalendarDate(status.data.verifiedUntil) : ""

  const pills: Record<string, StatusPill | undefined> = {
    verified: { tone: "ok", label: t("student.pill.verified") },
    expired: { tone: "destructive", label: t("student.pill.expired") },
  }

  const openCode = () => {
    isChangingEmail.current = false
    setIsCodeOpen(true)
  }

  const restoreFocus = () => {
    // Once confirmed, the form is gone.
    if (status.data?.status === "verified") return titleRef.current?.focus()
    if (!isChangingEmail.current) return enterCodeRef.current?.focus()
    emailRef.current?.focus()
    emailRef.current?.select()
  }

  return (
    <StatusCard
      title={t("student.title")}
      titleRef={titleRef}
      pill={pills[status.data?.status ?? ""]}
    >
      {status.isPending ? (
        <Skeleton className="h-10 w-full rounded-sm bg-secondary" />
      ) : status.isError ? (
        <>
          <p className={TEXT}>{t("student.loadError")}</p>
          <Button
            variant="outline"
            onClick={() => void status.refetch()}
            className="h-11"
          >
            {t("student.retry")}
          </Button>
        </>
      ) : status.data.status === "verified" ? (
        <div className="flex w-full items-center gap-3">
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ok-soft text-compact font-medium text-ok"
          >
            ✓
          </span>
          <p className="min-w-0 flex-1 text-compact text-foreground">
            {t("student.verified", { domain: status.data.domain, date: until })}
          </p>
        </div>
      ) : (
        <>
          <p className={TEXT}>
            {status.data.status === "expired"
              ? t("student.expired", { domain: status.data.domain, date: until })
              : t("student.intro")}
          </p>
          <EmailStep
            emailRef={emailRef}
            onSent={(email) => {
              setSentTo(email)
              openCode()
            }}
            enterCode={
              sentTo ? (
                <Button
                  ref={enterCodeRef}
                  type="button"
                  variant="ghost"
                  onClick={openCode}
                >
                  {t("student.enterCode")}
                </Button>
              ) : null
            }
          />
        </>
      )}
      {/* Outside the states above: it still says "confirmed" after the form has gone. */}
      <StudentCodeDialog
        isOpen={isCodeOpen}
        onOpenChange={setIsCodeOpen}
        email={sentTo ?? ""}
        avatarSeed={avatarSeed}
        onChangeEmail={() => {
          isChangingEmail.current = true
          setIsCodeOpen(false)
        }}
        onRestoreFocus={restoreFocus}
      />
    </StatusCard>
  )
}
