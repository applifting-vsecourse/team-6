import { useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Link } from "@tanstack/react-router"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { Trans, useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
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
import { applyFieldErrors } from "@/lib/errorMessage"

import { AcceptRulesField } from "@/features/auth/components/AcceptRulesField"
import { PasswordField } from "@/features/auth/components/PasswordField"
import {
  createSignUpSchema,
  PASSWORD_MIN_LENGTH,
  signUpDefaults,
  type SignUpValues,
} from "@/features/auth/lib/signUpSchema"

type SignUpFormProps = {
  isLoading: boolean
  /** Lets the page draw the live avatar preview from what is being typed. */
  onUsernameChange?: (value: string) => void
  /** The avatar looks away while a password is typed. */
  onPasswordFocusChange?: (isFocused: boolean) => void
  /** Rejects when the sign-up fails; the form shows why, under the field it is about if it can. */
  onSubmit: (values: SignUpValues) => void | Promise<void>
}

export function SignUpForm({
  isLoading,
  onUsernameChange,
  onPasswordFocusChange,
  onSubmit,
}: SignUpFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createSignUpSchema(t), [t])
  const form = useForm<SignUpValues>({
    resolver: zodResolver(schema),
    defaultValues: signUpDefaults,
  })
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (values: SignUpValues) => {
    setErrorMessage(null)
    try {
      await onSubmit(values)
    } catch (error) {
      setErrorMessage(applyFieldErrors(error, form, "errors.signUpFailed"))
    }
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={form.handleSubmit(handleSubmit)}
        className="space-y-5"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("auth.name")}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="name"
                  {...field}
                />
              </FormControl>
              <FormDescription>{t("auth.nameHint")}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("auth.username")}</FormLabel>
              <FormControl>
                <Input
                  autoComplete="username"
                  {...field}
                  onChange={(event) => {
                    field.onChange(event)
                    onUsernameChange?.(event.target.value)
                  }}
                />
              </FormControl>
              <FormDescription>{t("auth.usernameHint")}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t("auth.email")}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder={t("auth.emailPlaceholder")}
                  autoComplete="email"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <PasswordField
          control={form.control}
          name="password"
          label={t("auth.password")}
          hint={t("auth.passwordHint", { count: PASSWORD_MIN_LENGTH })}
          onFocusChange={onPasswordFocusChange}
        />

        <PasswordField
          control={form.control}
          name="passwordConfirmation"
          label={t("auth.confirmPassword")}
          onFocusChange={onPasswordFocusChange}
        />

        <AcceptRulesField control={form.control} />

        {/* Information, not consent: no checkbox. A new tab keeps what is typed in the form. */}
        <p className="text-small text-muted-foreground">
          <Trans
            i18nKey="auth.privacyNote"
            components={{
              privacy: (
                <Link
                  to={ROUTES.privacy}
                  target="_blank"
                  className="font-medium text-foreground underline underline-offset-4"
                />
              ),
            }}
          />
        </p>

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isLoading}
        >
          {isLoading ? <Loader2 className="size-4 animate-spin" /> : null}
          {t("auth.createAccount")}
        </Button>
      </form>
    </Form>
  )
}
