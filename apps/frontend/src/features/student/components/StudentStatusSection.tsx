import { useId, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useQuery } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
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
import {
  useConfirmStudentCode,
  useRequestStudentCode,
} from "@/features/student/hooks/useStudentVerification"

const TEXT = "text-small text-muted-foreground md:text-compact"

const createEmailSchema = (t: TFunction) =>
  z.object({
    email: z
      .string()
      .trim()
      .min(1, t("student.validation.emailRequired"))
      .email(t("student.validation.emailInvalid")),
  })

const createCodeSchema = (t: TFunction) =>
  z.object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, t("student.validation.codeInvalid")),
  })

function EmailStep({ onSent }: { onSent: (email: string) => void }) {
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
        <Button
          type="submit"
          variant="outline"
          className="self-start"
          disabled={request.isPending}
        >
          {request.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
          {t("student.sendCode")}
        </Button>
      </form>
    </Form>
  )
}

function CodeStep({ email, onChangeEmail }: { email: string; onChangeEmail: () => void }) {
  const { t } = useTranslation()
  const schema = useMemo(() => createCodeSchema(t), [t])
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
  })
  const confirm = useConfirmStudentCode()
  const resend = useRequestStudentCode()
  const error = confirm.error ?? resend.error

  const submit = form.handleSubmit(({ code }) =>
    confirm.mutate(code, { onSuccess: () => toast.success(t("student.success")) }),
  )

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-3"
      >
        <p className={TEXT}>{t("student.codeSent", { email })}</p>
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel>{t("student.code")}</FormLabel>
              <FormControl>
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{getErrorMessage(error)}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            variant="outline"
            disabled={confirm.isPending}
          >
            {confirm.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {t("student.confirm")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={resend.isPending}
            onClick={() => {
              confirm.reset()
              resend.mutate(email)
            }}
          >
            {t("student.sendAgain")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onChangeEmail}
          >
            {t("student.changeEmail")}
          </Button>
        </div>
      </form>
    </Form>
  )
}

/**
 * Student status on the profile page (story #257): students of Czech universities use Kvintet
 * for free once they confirm a university e-mail. The server decides; this only shows and asks.
 */
export function StudentStatusSection() {
  const { t } = useTranslation()
  const titleId = useId()
  const status = useQuery(studentStatusQueryOptions())
  const [sentTo, setSentTo] = useState<string | null>(null)
  const until = status.data?.verifiedUntil ? formatLongDate(status.data.verifiedUntil) : ""

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-2.5 border-t border-border pt-5 md:pt-6"
    >
      <h2
        id={titleId}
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
          {sentTo ? (
            <CodeStep
              email={sentTo}
              onChangeEmail={() => setSentTo(null)}
            />
          ) : (
            <EmailStep onSent={setSentTo} />
          )}
        </>
      )}
    </section>
  )
}
