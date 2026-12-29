import { useMemo } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import type { TFunction } from "i18next"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { applyFieldErrors } from "@/lib/errorMessage"

import { StudentCodeDone } from "@/features/student/components/StudentCodeDone"
import { StudentCodeHeader } from "@/features/student/components/StudentCodeHeader"
import {
  useConfirmStudentCode,
  useRequestStudentCode,
} from "@/features/student/hooks/useStudentVerification"

const CODE_LENGTH = 6
const LINK = "h-auto p-0 text-small font-normal text-highlight underline"

const createCodeSchema = (t: TFunction) =>
  z.object({ code: z.string().regex(/^\d{6}$/, t("student.validation.codeInvalid")) })

type StudentCodeFormProps = {
  /** Where the code went. */
  email: string
  avatarSeed: string
  onClose: () => void
  onChangeEmail: () => void
}

/** The code from the e-mail and, once it is right, the confirmation (Figma S9, S9b, M11f). */
export function StudentCodeForm({
  email,
  avatarSeed,
  onClose,
  onChangeEmail,
}: StudentCodeFormProps) {
  const { t } = useTranslation()
  const schema = useMemo(() => createCodeSchema(t), [t])
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
    // An error goes away with the next key (below) and is not replaced while the code is typed.
    reValidateMode: "onSubmit",
  })
  const confirm = useConfirmStudentCode()
  const resend = useRequestStudentCode()

  const showError = (error: unknown) => {
    const message = applyFieldErrors(error, form)
    if (message) form.setError("code", { type: "server", message }, { shouldFocus: true })
  }

  const submit = form.handleSubmit(({ code }) => confirm.mutate(code, { onError: showError }))

  const sendAgain = () =>
    resend.mutate(email, {
      onSuccess: () => {
        // Focus first: a reset forgets the field until the next render.
        form.setFocus("code")
        form.reset()
        toast.success(t("student.codeResent"))
      },
      onError: showError,
    })

  if (confirm.data) {
    return (
      <StudentCodeDone
        status={confirm.data}
        avatarSeed={avatarSeed}
        onClose={onClose}
      />
    )
  }

  return (
    <Form {...form}>
      <StudentCodeHeader
        avatarSeed={avatarSeed}
        title={t("student.codeTitle")}
      >
        {t("student.codeSent", { email })}
      </StudentCodeHeader>
      <form
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-4.5"
      >
        <FormField
          control={form.control}
          name="code"
          render={({ field }) => (
            <FormItem className="gap-4.5">
              <FormLabel className="text-small font-normal data-[error=true]:text-foreground">
                {t("student.code")}
              </FormLabel>
              <FormControl>
                <InputOTP
                  maxLength={CODE_LENGTH}
                  pattern="^\d*$"
                  pasteTransformer={(text) => text.replace(/\D/g, "")}
                  {...field}
                  onChange={(code) => {
                    form.clearErrors("code")
                    field.onChange(code)
                  }}
                >
                  <InputOTPGroup>
                    {Array.from({ length: CODE_LENGTH }, (_, index) => (
                      <InputOTPSlot
                        key={index}
                        index={index}
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </FormControl>
              <FormMessage
                role="alert"
                className="text-small"
              />
            </FormItem>
          )}
        />
        <div className="flex flex-wrap gap-4">
          <Button
            type="button"
            variant="link"
            className={LINK}
            disabled={resend.isPending}
            onClick={sendAgain}
          >
            {t("student.sendAgain")}
          </Button>
          <Button
            type="button"
            variant="link"
            className={LINK}
            onClick={onChangeEmail}
          >
            {t("student.changeEmail")}
          </Button>
        </div>
        <DialogFooter className="sm:gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
          >
            {t("student.cancel")}
          </Button>
          <Button
            type="submit"
            disabled={confirm.isPending}
          >
            {confirm.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {t("student.confirm")}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  )
}
