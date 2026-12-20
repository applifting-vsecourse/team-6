import { HTTPError } from "ky"

import i18n from "@/i18n"

import { applyFieldErrors, getErrorMessage, toAuthError } from "./errorMessage"

const httpError = (data: unknown) =>
  Object.assign(Object.create(HTTPError.prototype) as HTTPError, { data })

afterEach(() => i18n.changeLanguage("en"))

describe("getErrorMessage", () => {
  it("translates backend validation codes", () => {
    const error = httpError({
      code: "validation_failed",
      errors: [
        { field: "text", code: "isNotEmpty" },
        { field: "text", code: "maxLength" },
        { field: "other", code: "maxLength" },
      ],
    })
    expect(getErrorMessage(error)).toBe("Value is required, Value is too long")
  })

  it("falls back to a generic validation text for unknown constraints", () => {
    const error = httpError({ code: "validation_failed", errors: [{ field: "a", code: "weird" }] })
    expect(getErrorMessage(error)).toBe("Invalid value")
  })

  it("translates plain backend codes and uses the fallback for unknown ones", () => {
    expect(getErrorMessage(httpError({ code: "unauthorized" }))).toBe("You need to sign in first.")
    expect(getErrorMessage(httpError({ code: "too_many_requests" }))).toBe(
      "Too many requests. Please slow down and try again later.",
    )
    expect(getErrorMessage(httpError({ code: "brand_new" }), "errors.signInFailed")).toBe(
      "Sign in failed",
    )
    expect(getErrorMessage(httpError(undefined))).toBe("An unexpected error occurred.")
  })

  it("translates BetterAuth codes", () => {
    const error = toAuthError({ code: "INVALID_EMAIL_OR_PASSWORD", message: "English text" })
    expect(getErrorMessage(error, "errors.signInFailed")).toBe(
      "Email or password is wrong. Please try again.",
    )
  })

  it("never shows the server's English message", () => {
    const error = toAuthError({ code: "SOMETHING_NEW", message: "Server English text" })
    expect(getErrorMessage(error, "errors.signUpFailed")).toBe("Sign up failed")
  })

  it("translates profile and reference error codes in both English and Czech", async () => {
    expect(getErrorMessage(httpError({ code: "PROFILE_ROLE_REQUIRED" }))).toBe(
      "Pick at least one role.",
    )
    expect(getErrorMessage(httpError({ code: "PROFILE_LOCATION_REQUIRED" }))).toBe(
      "Choose a place on the map.",
    )
    expect(getErrorMessage(httpError({ code: "PROFILE_AVAILABILITY_REQUIRED" }))).toBe(
      "Pick at least one day and time of day.",
    )
    expect(getErrorMessage(httpError({ code: "CITY_NOT_FOUND" }))).toBe(
      "We couldn't find this city.",
    )
    expect(getErrorMessage(httpError({ code: "TAGS_NOT_FOUND" }))).toBe(
      "Some of the selected tags no longer exist. Please pick them again.",
    )

    await i18n.changeLanguage("cs")
    expect(getErrorMessage(httpError({ code: "PROFILE_ROLE_REQUIRED" }))).toBe(
      "Vyber alespoň jednu roli.",
    )
    expect(getErrorMessage(httpError({ code: "PROFILE_LOCATION_REQUIRED" }))).toBe(
      "Zvol místo na mapě.",
    )
    expect(getErrorMessage(httpError({ code: "PROFILE_AVAILABILITY_REQUIRED" }))).toBe(
      "Vyber alespoň jeden den a denní dobu.",
    )
    expect(getErrorMessage(httpError({ code: "CITY_NOT_FOUND" }))).toBe("Toto město jsme nenašli.")
    expect(getErrorMessage(httpError({ code: "TAGS_NOT_FOUND" }))).toBe(
      "Některé vybrané štítky už neexistují. Vyber je prosím znovu.",
    )
  })

  it("follows the active language", async () => {
    await i18n.changeLanguage("cs")
    expect(getErrorMessage(httpError({ code: "unauthorized" }))).toBe("Nejdřív se musíš přihlásit.")
  })
})

describe("applyFieldErrors", () => {
  const formWith = (...fields: string[]) => ({
    getValues: vi.fn(() => Object.fromEntries(fields.map((field) => [field, ""]))),
    setError: vi.fn(),
  })
  const apply = (error: unknown, form: ReturnType<typeof formWith>) =>
    applyFieldErrors(error, form as never, "errors.signUpFailed")

  it("puts each validation error under its field and focuses the first in the form's order", () => {
    const form = formWith("title", "description")
    const error = httpError({
      code: "validation_failed",
      errors: [
        { field: "description", code: "minLength" },
        { field: "title", code: "isNotEmpty" },
        { field: "title", code: "maxLength" },
      ],
    })

    expect(apply(error, form)).toBeNull()
    expect(form.setError.mock.calls).toEqual([
      [
        "title",
        { type: "server", message: "Value is required, Value is too long" },
        { shouldFocus: true },
      ],
      ["description", { type: "server", message: "Value is too short" }, { shouldFocus: false }],
    ])
  })

  it("returns only what belongs to no field of the form", () => {
    const form = formWith("title")
    const error = httpError({
      code: "validation_failed",
      errors: [
        { field: "title", code: "isNotEmpty" },
        { field: "extra", code: "whitelistValidation" },
      ],
    })

    expect(apply(error, form)).toBe("Unexpected field")
    expect(form.setError).toHaveBeenCalledOnce()
  })

  it("knows which field a BetterAuth code is about, if the form has it", () => {
    const error = toAuthError({ code: "USERNAME_IS_ALREADY_TAKEN" })
    const form = formWith("username")

    expect(apply(error, form)).toBeNull()
    expect(form.setError).toHaveBeenCalledWith(
      "username",
      { type: "server", message: "This username is already taken." },
      { shouldFocus: true },
    )
    expect(apply(error, formWith("email"))).toBe("This username is already taken.")
  })

  it.each([
    [httpError({ code: "already_in_kvintet" }), "You are already in a kvintet."],
    [httpError(undefined), "Sign up failed"],
    [toAuthError({ code: "SOMETHING_NEW" }), "Sign up failed"],
    [undefined, "Sign up failed"],
  ])("returns the message of any other error", (error, message) => {
    const form = formWith("title")

    expect(apply(error, form)).toBe(message)
    expect(form.setError).not.toHaveBeenCalled()
  })
})
