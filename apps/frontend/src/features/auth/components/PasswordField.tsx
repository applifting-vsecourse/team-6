import type { Control } from "react-hook-form"

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"

import type { SignUpValues } from "@/features/auth/lib/signUpSchema"

type PasswordFieldProps = {
  control: Control<SignUpValues>
  name: "password" | "passwordConfirmation"
  label: string
  hint?: string
  onFocusChange?: (isFocused: boolean) => void
}

/** A new password on the sign-up form; tells the page while it is being typed. */
export function PasswordField({ control, name, label, hint, onFocusChange }: PasswordFieldProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <FormControl>
            <Input
              type="password"
              autoComplete="new-password"
              {...field}
              onFocus={() => onFocusChange?.(true)}
              onBlur={() => {
                field.onBlur()
                onFocusChange?.(false)
              }}
            />
          </FormControl>
          {hint ? <FormDescription>{hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  )
}
