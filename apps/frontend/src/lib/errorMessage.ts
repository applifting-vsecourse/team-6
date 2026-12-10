import { HTTPError } from "ky"
import type { FieldValues, Path, UseFormReturn } from "react-hook-form"

import i18n from "@/i18n"

type FieldError = { field: string; code: string }
type ApiErrorBody = { code?: string; errors?: FieldError[] }
type FallbackKey = "errors.unexpected" | "errors.signInFailed" | "errors.signUpFailed"

// Keys built from server codes are dynamic, so they can't go through the typed `t`.
const translateIfKnown = (key: string) =>
  i18n.exists(key) ? (i18n.t as (key: string) => string)(key) : undefined

// BetterAuth reports `{ message, code }` objects; keep the code on a real Error.
export const toAuthError = (error: { message?: string; code?: string }) =>
  Object.assign(new Error(error.message ?? "Auth request failed"), { code: error.code })

const validationText = (errors: FieldError[]) => {
  const reasons = errors.map(
    (e) => translateIfKnown(`validation.${e.code}`) ?? i18n.t("validation.invalid"),
  )
  return [...new Set(reasons)].join(", ")
}

// Turns anything thrown by the API client or auth client into translated UI text.
// Never shows the server's own message, which is English.
// Validation reasons come without field names: a form shows them with `applyFieldErrors` instead.
export function getErrorMessage(error: unknown, fallback: FallbackKey = "errors.unexpected") {
  if (error instanceof HTTPError) {
    const body = error.data as ApiErrorBody | undefined
    if (body?.errors?.length) return validationText(body.errors)
    const translated = body?.code ? translateIfKnown(`errors.${body.code}`) : undefined
    return translated ?? i18n.t(fallback)
  }

  const code = (error as { code?: unknown } | null)?.code
  if (typeof code === "string") {
    return translateIfKnown(`errors.auth.${code}`) ?? i18n.t(fallback)
  }
  return i18n.t(fallback)
}

// BetterAuth names what is wrong only in the code, never the field.
const AUTH_ERROR_FIELDS: Record<string, string> = {
  CODE_OF_CONDUCT_REQUIRED: "acceptCodeOfConduct",
  INVALID_EMAIL: "email",
  INVALID_USERNAME: "username",
  PASSWORD_TOO_LONG: "password",
  PASSWORD_TOO_SHORT: "password",
  USERNAME_IS_ALREADY_TAKEN: "username",
  USERNAME_TOO_SHORT: "username",
  USER_ALREADY_EXISTS: "email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email",
}

/**
 * Shows what the server rejected under the form's own fields and focuses the first of them.
 * Returns the text of whatever belongs to no field, for the form's alert, or `null`.
 * Call it where the form's submit fails.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  form: Pick<UseFormReturn<T>, "getValues" | "setError">,
  fallback?: FallbackKey,
): string | null {
  const fields = Object.keys(form.getValues())

  if (error instanceof HTTPError) {
    const errors = (error.data as ApiErrorBody | undefined)?.errors ?? []
    const failed = fields.filter((field) => errors.some((e) => e.field === field))
    failed.forEach((field, index) => {
      const message = validationText(errors.filter((e) => e.field === field))
      form.setError(field as Path<T>, { type: "server", message }, { shouldFocus: index === 0 })
    })
    if (failed.length === 0) return getErrorMessage(error, fallback)
    const rest = errors.filter((e) => !failed.includes(e.field))
    return rest.length > 0 ? validationText(rest) : null
  }

  const message = getErrorMessage(error, fallback)
  const code = (error as { code?: unknown } | null | undefined)?.code
  const field = typeof code === "string" ? AUTH_ERROR_FIELDS[code] : undefined
  if (!field || !fields.includes(field)) return message
  form.setError(field as Path<T>, { type: "server", message }, { shouldFocus: true })
  return null
}
