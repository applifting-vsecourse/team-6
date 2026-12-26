import { useFormContext } from "react-hook-form"

import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import type { VenueFormValues } from "@/features/venue/lib/venueForm"

type VenueChipsFieldProps = {
  name: "type" | "visibility"
  label: string
  options: { value: string; label: string }[]
}

export function VenueChipsField({ name, label, options }: VenueChipsFieldProps) {
  const { control } = useFormContext<VenueFormValues>()

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1.5">
          <FormLabel id={`venue-${name}-label`}>{label}</FormLabel>
          <FormControl>
            <ToggleGroup
              type="single"
              variant="outline"
              spacing={2}
              value={field.value}
              aria-labelledby={`venue-${name}-label`}
              className="flex-wrap"
              // Radix reports "" when the pressed chip is clicked again: stay on it.
              onValueChange={(value) => {
                if (value) field.onChange(value)
              }}
            >
              {options.map((option) => (
                <ToggleGroupItem
                  key={option.value}
                  value={option.value}
                  className="h-auto min-h-8 rounded-full py-1 text-small font-normal whitespace-normal data-[state=on]:border-highlight data-[state=on]:bg-highlight-soft data-[state=on]:text-highlight"
                >
                  {option.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </FormControl>
          <FormMessage className="text-small" />
        </FormItem>
      )}
    />
  )
}
