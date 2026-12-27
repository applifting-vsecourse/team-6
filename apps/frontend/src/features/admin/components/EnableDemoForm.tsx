import { useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import type { TFunction } from "i18next"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { applyFieldErrors } from "@/lib/errorMessage"

import { useEnableBillingDemo } from "@/features/admin/hooks/useBillingDemo"

const createEmailSchema = (t: TFunction) =>
  z.object({ email: z.string().trim().email(t("validation.isEmail")) })

export function EnableDemoForm() {
  const { t } = useTranslation()
  const schema = useMemo(() => createEmailSchema(t), [t])
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  })
  const enable = useEnableBillingDemo()

  const submit = form.handleSubmit(({ email }) =>
    enable.mutate(email, {
      onSuccess: () => form.reset(),
      onError: (error) => {
        // The rest (no such account) is about the only field too.
        const message = applyFieldErrors(error, form)
        if (message) form.setError("email", { type: "server", message }, { shouldFocus: true })
      },
    }),
  )

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-3 md:items-start"
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="gap-1.5">
              <FormLabel>{t("admin.demo.email")}</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="off"
                  className="md:w-64"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          disabled={enable.isPending}
        >
          {enable.isPending ? t("admin.demo.enabling") : t("admin.demo.enable")}
        </Button>
      </form>
    </Form>
  )
}
