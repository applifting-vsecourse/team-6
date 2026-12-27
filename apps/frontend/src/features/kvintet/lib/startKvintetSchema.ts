import type { TFunction } from "i18next"
import { z } from "zod"

// Same limits as the backend DTO; the server stays the authority.
const TITLE_MAX = 120

const DESCRIPTION_MIN = 10

export const DESCRIPTION_MAX = 280

export const CATEGORIES_MAX = 3

export const createStartKvintetSchema = (t: TFunction) =>
  z.object({
    title: z
      .string()
      .trim()
      .min(1, t("kvintet.validation.titleRequired"))
      .max(TITLE_MAX, t("kvintet.validation.titleTooLong", { max: TITLE_MAX })),
    categorySlugs: z
      .array(z.string())
      .min(1, t("kvintet.validation.categoryRequired"))
      .max(CATEGORIES_MAX),
    description: z
      .string()
      .trim()
      .min(1, t("kvintet.validation.descriptionRequired"))
      .min(DESCRIPTION_MIN, t("kvintet.validation.descriptionTooShort", { min: DESCRIPTION_MIN }))
      .max(DESCRIPTION_MAX, t("kvintet.validation.descriptionTooLong", { max: DESCRIPTION_MAX })),
  })

export type StartKvintetValues = z.infer<ReturnType<typeof createStartKvintetSchema>>

export const startKvintetDefaults: StartKvintetValues = {
  title: "",
  categorySlugs: [],
  description: "",
}
