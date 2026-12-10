import { useTranslation } from "react-i18next"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/errorMessage"

type ProfileErrorProps = {
  error: unknown
  onRetry: () => void
}

export function ProfileError({ error, onRetry }: ProfileErrorProps) {
  const { t } = useTranslation()

  return (
    <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 py-7 md:py-12">
      <Alert variant="destructive">
        <AlertTitle>{t("profile.error.title")}</AlertTitle>
        <AlertDescription className="mt-2 flex flex-col items-start gap-4">
          <span>{getErrorMessage(error)}</span>
          <Button
            variant="outline"
            onClick={onRetry}
          >
            {t("common.retry")}
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  )
}
