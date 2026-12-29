import { useMemo, type ReactNode, type RefObject } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { getErrorMessage } from "@/lib/errorMessage"

import { useRequestStudentCode } from "@/features/student/hooks/useStudentVerification"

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

export function EmailStep({ emailRef, onSent, enterCode }: EmailStepProps) {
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
