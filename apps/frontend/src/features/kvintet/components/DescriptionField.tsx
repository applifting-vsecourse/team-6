import type { Control } from "react-hook-form"
import { useTranslation } from "react-i18next"

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Textarea } from "@/components/ui/textarea"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import { DESCRIPTION_MAX, type StartKvintetValues } from "@/features/kvintet/lib/startKvintetSchema"

/** The description of a new kvintet, with a counter that turns red at the limit. */
export function DescriptionField({ control }: { control: Control<StartKvintetValues> }) {
  const { t } = useTranslation()

  return (
    <FormField
      control={control}
      name="description"
      render={({ field }) => {
        const isAtLimit = field.value.length >= DESCRIPTION_MAX
        return (
          <FormItem>
            <FormLabel>{t("kvintet.dialog.details")}</FormLabel>
            <FormControl>
              <Textarea
                className={cn(
                  "resize-none bg-card",
                  isAtLimit &&
                    "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20",
                )}
                placeholder={t("kvintet.dialog.detailsPlaceholder")}
                maxLength={DESCRIPTION_MAX}
                {...field}
              />
            </FormControl>
            <FormDescription
              className={cn(
                "justify-self-end font-mono text-meta",
                isAtLimit && "text-destructive",
              )}
            >
              {t("kvintet.dialog.detailsCount", {
                length: formatNumber(field.value.length),
                max: formatNumber(DESCRIPTION_MAX),
              })}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}
