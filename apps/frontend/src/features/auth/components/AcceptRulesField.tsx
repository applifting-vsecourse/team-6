import { Link } from "@tanstack/react-router"
import type { Control } from "react-hook-form"
import { Trans } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Checkbox } from "@/components/ui/checkbox"
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"

import type { SignUpValues } from "@/features/auth/lib/signUpSchema"

/** Consent to the community rules, with a link that keeps what is typed in the form. */
export function AcceptRulesField({ control }: { control: Control<SignUpValues> }) {
  return (
    <FormField
      control={control}
      name="acceptCodeOfConduct"
      render={({ field }) => (
        <FormItem>
          <div className="flex items-start gap-3">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
                ref={field.ref}
                className="mt-0.5"
              />
            </FormControl>
            {/* block: the base label is flex, which would split the sentence around the link */}
            <FormLabel className="block leading-snug font-normal">
              <Trans
                i18nKey="auth.acceptCodeOfConduct"
                components={{
                  coc: (
                    <Link
                      to={ROUTES.codeOfConduct}
                      target="_blank"
                      className="font-medium text-foreground underline underline-offset-4"
                    />
                  ),
                }}
              />
            </FormLabel>
          </div>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
