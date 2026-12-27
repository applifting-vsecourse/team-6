import { useId, useState } from "react"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getErrorMessage } from "@/lib/errorMessage"

import { useEnableBillingDemo } from "@/features/admin/hooks/useBillingDemo"

export function EnableDemoForm() {
  const { t } = useTranslation()
  const fieldId = useId()
  const errorId = useId()
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const enable = useEnableBillingDemo()

  return (
    <form
      noValidate
      className="flex flex-col gap-2 md:flex-row md:items-end md:gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const parsed = z.email().safeParse(email.trim())
        if (!parsed.success) {
          setError(t("validation.isEmail"))
          return
        }
        setError(null)
        enable.mutate(parsed.data, {
          onSuccess: () => setEmail(""),
          onError: (e) => setError(getErrorMessage(e)),
        })
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fieldId}>{t("admin.demo.email")}</Label>
        <Input
          id={fieldId}
          type="email"
          autoComplete="off"
          className="md:w-64"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      <Button
        type="submit"
        disabled={enable.isPending}
      >
        {enable.isPending ? t("admin.demo.enabling") : t("admin.demo.enable")}
      </Button>
      {error ? (
        <p
          id={errorId}
          className="text-small text-destructive md:self-center"
        >
          {error}
        </p>
      ) : null}
    </form>
  )
}
