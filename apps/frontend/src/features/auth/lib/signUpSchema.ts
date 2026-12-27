import type { TFunction } from "i18next"
import { z } from "zod"

export const PASSWORD_MIN_LENGTH = 8

export const createSignUpSchema = (t: TFunction) =>
  z
    .object({
      email: z
        .string()
        .trim()
        .min(1, t("auth.validation.emailRequired"))
        .email(t("auth.validation.emailInvalid")),
      name: z.string().trim().min(1, t("auth.validation.nameRequired")),
      username: z.string().trim().min(1, t("auth.validation.usernameRequired")),
      password: z
        .string()
        .trim()
        .min(PASSWORD_MIN_LENGTH, t("auth.validation.passwordMin", { count: PASSWORD_MIN_LENGTH })),
      passwordConfirmation: z
        .string()
        .trim()
        .min(1, t("auth.validation.passwordConfirmationRequired")),
      acceptCodeOfConduct: z.boolean().refine((isAccepted) => isAccepted, {
        message: t("auth.validation.codeOfConductRequired"),
      }),
    })
    .refine((values) => values.password === values.passwordConfirmation, {
      message: t("auth.validation.passwordsMatch"),
      path: ["passwordConfirmation"],
    })

export type SignUpValues = z.infer<ReturnType<typeof createSignUpSchema>>

export const signUpDefaults: SignUpValues = {
  email: "",
  name: "",
  username: "",
  password: "",
  passwordConfirmation: "",
  acceptCodeOfConduct: false,
}
