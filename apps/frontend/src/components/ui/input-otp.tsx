import * as React from "react"
import { OTPInput, OTPInputContext } from "input-otp"

import { cn } from "@/lib/utils"

// One real text field; the slots only draw its characters, so typing, deleting and pasting work as
// in any input.
function InputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput> & {
  containerClassName?: string
}) {
  return (
    <OTPInput
      data-slot="input-otp"
      containerClassName={cn("flex items-center has-disabled:opacity-50", containerClassName)}
      className={cn("disabled:cursor-not-allowed", className)}
      {...props}
    />
  )
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-otp-group"
      // The field itself says its value; the drawn digits would be read out a second time.
      aria-hidden
      className={cn("flex w-full items-center gap-1.5 sm:gap-2.5", className)}
      {...props}
    />
  )
}

function InputOTPSlot({
  index,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  index: number
}) {
  const inputOTPContext = React.useContext(OTPInputContext)
  const { char, isActive } = inputOTPContext?.slots[index] ?? {}

  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive}
      // Figma S9 / M11f: 56 × 64, on a phone 48 × 56 (narrower where six would not fit).
      className={cn(
        "flex h-14 max-w-12 min-w-0 flex-1 items-center justify-center rounded-[10px] border border-input bg-background text-h2 font-semibold text-foreground transition-colors data-[active=true]:border-2 data-[active=true]:border-highlight sm:h-16 sm:max-w-14",
        className,
      )}
      {...props}
    >
      {char}
    </div>
  )
}

export { InputOTP, InputOTPGroup, InputOTPSlot }
