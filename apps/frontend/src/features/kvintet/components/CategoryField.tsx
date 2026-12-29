import { useQuery } from "@tanstack/react-query"
import type { Control } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { referenceQueryOptions } from "@/lib/reference"

import { CATEGORIES_MAX, type StartKvintetValues } from "@/features/kvintet/lib/startKvintetSchema"
import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** The topics of a new kvintet, as chips; at most `CATEGORIES_MAX`. */
export function CategoryField({ control }: { control: Control<StartKvintetValues> }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const { data: reference } = useQuery(referenceQueryOptions())

  return (
    <FormField
      control={control}
      name="categorySlugs"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{t("kvintet.dialog.category")}</FormLabel>
          <FormControl>
            <ToggleGroup
              type="multiple"
              variant="outline"
              spacing={2}
              role="group"
              aria-label={t("kvintet.dialog.category")}
              value={field.value}
              onValueChange={field.onChange}
              className="w-auto flex-wrap justify-start"
            >
              {reference?.categories.map(({ slug }) => (
                <ToggleGroupItem
                  key={slug}
                  value={slug}
                  // A fourth cannot be picked; the chosen ones stay pressable to undo.
                  disabled={!field.value.includes(slug) && field.value.length >= CATEGORIES_MAX}
                  className="h-8 rounded-full border-input px-3 font-semibold text-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90"
                >
                  {label("categories", slug)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
