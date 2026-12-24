import { useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { formatLongDate } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { studentStatusQueryOptions } from "@/features/student/api/studentApi"
import { StudentCodeDialog } from "@/features/student/components/StudentCodeDialog"
import { useRequestStudentCode } from "@/features/student/hooks/useStudentVerification"

const TEXT = "text-small text-muted-foreground md:text-compact"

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
        className="flex flex-col gap-3"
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
                  {...field}
                  ref={(input) => {
                    field.ref(input)
                    emailRef.current = input
                  }}
                />
              </FormControl>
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
  const titleId = useId()
  const status = useQuery(studentStatusQueryOptions())
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [isCodeOpen, setIsCodeOpen] = useState(false)
  const isChangingEmail = useRef(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const enterCodeRef = useRef<HTMLButtonElement>(null)
  const until = status.data?.verifiedUntil ? formatLongDate(status.data.verifiedUntil) : ""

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
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-2.5 border-t border-border pt-5 md:pt-6"
    >
      <h2
        ref={titleRef}
        id={titleId}
        tabIndex={-1}
        className="text-h3 font-semibold text-foreground"
      >
        {t("student.title")}
      </h2>
      {status.isPending ? (
        <Skeleton className="h-10 w-full" />
      ) : status.isError ? (
        <div className="flex flex-col items-start gap-2">
          <p className={TEXT}>{t("student.loadError")}</p>
          <Button
            variant="outline"
            onClick={() => void status.refetch()}
          >
            {t("student.retry")}
          </Button>
        </div>
      ) : status.data.status === "verified" ? (
        <p className={TEXT}>{t("student.verified", { domain: status.data.domain, date: until })}</p>
      ) : (
        <>
          <p className={TEXT}>
            {status.data.status === "expired"
              ? t("student.expired", { domain: status.data.domain, date: until })
              : t("student.intro")}
          </p>
          <p className={TEXT}>{t("student.privacy")}</p>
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
    </section>
  )
}
