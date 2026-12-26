import type { ComponentProps } from "react"
import { useFormContext } from "react-hook-form"

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"

import type { VenueFormValues } from "@/features/venue/lib/venueForm"

type TextFieldName = Exclude<keyof VenueFormValues, "latitude" | "longitude">

type VenueTextFieldProps = Omit<ComponentProps<typeof Input>, "name" | "value" | "onChange"> & {
  name: TextFieldName
  label: string
  hint?: string
}

/** One line of text with its label, hint and error. */
export function VenueTextField({ name, label, hint, onBlur, ...input }: VenueTextFieldProps) {
  const { control } = useFormContext<VenueFormValues>()

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start gap-1.5">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              {...input}
              {...field}
              onBlur={(event) => {
                field.onBlur()
                onBlur?.(event)
              }}
            />
          </FormControl>
          {/* Always there: the field's aria-describedby points at it. */}
          <FormDescription className="text-small empty:hidden">{hint}</FormDescription>
          <FormMessage className="text-small" />
        </FormItem>
      )}
    />
  )
}
