import { useRef, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { StatusCard, type StatusPill } from "@/components/StatusCard"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCalendarDate } from "@/lib/date"

import { studentStatusQueryOptions } from "@/features/student/api/studentApi"
import { EmailStep } from "@/features/student/components/EmailStep"
import { StudentCodeDialog } from "@/features/student/components/StudentCodeDialog"

const TEXT = "text-compact text-muted-foreground"

/**
 * Student status on the profile page (story #257): students of Czech universities use Kvintet
 * for free once they confirm a university e-mail. The server decides; this only shows and asks.
 */
export function StudentStatusSection({ avatarSeed }: { avatarSeed: string }) {
  const { t } = useTranslation()
  const status = useQuery(studentStatusQueryOptions())
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [isCodeOpen, setIsCodeOpen] = useState(false)
  const isChangingEmail = useRef(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const enterCodeRef = useRef<HTMLButtonElement>(null)
  const until = status.data?.verifiedUntil ? formatCalendarDate(status.data.verifiedUntil) : ""

  const pills: Record<string, StatusPill | undefined> = {
    verified: { tone: "ok", label: t("student.pill.verified") },
    expired: { tone: "destructive", label: t("student.pill.expired") },
  }

  const openCode = () => {
    isChangingEmail.current = false
    setIsCodeOpen(true)
  }

  const restoreFocus = () => {
    // Once confirmed, the form is gone.
    if (status.data?.status === "verified") return titleRef.current?.focus()
    if (!isChangingEmail.current) return enterCodeRef.current?.focus()
    emailRef.current?.focus()
    emailRef.current?.select()
  }

  return (
    <StatusCard
      title={t("student.title")}
      titleRef={titleRef}
      pill={pills[status.data?.status ?? ""]}
    >
      {status.isPending ? (
        <Skeleton className="h-10 w-full rounded-sm bg-secondary" />
      ) : status.isError ? (
        <>
          <p className={TEXT}>{t("student.loadError")}</p>
          <Button
            variant="outline"
            onClick={() => void status.refetch()}
            className="h-11"
          >
            {t("student.retry")}
          </Button>
        </>
      ) : status.data.status === "verified" ? (
        <div className="flex w-full items-center gap-3">
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ok-soft text-compact font-medium text-ok"
          >
            ✓
          </span>
          <p className="min-w-0 flex-1 text-compact text-foreground">
            {t("student.verified", { domain: status.data.domain, date: until })}
          </p>
        </div>
      ) : (
        <>
          <p className={TEXT}>
            {status.data.status === "expired"
              ? t("student.expired", { domain: status.data.domain, date: until })
              : t("student.intro")}
          </p>
          <EmailStep
            emailRef={emailRef}
            onSent={(email) => {
              setSentTo(email)
              openCode()
            }}
            enterCode={
              sentTo ? (
                <Button
                  ref={enterCodeRef}
                  type="button"
                  variant="ghost"
                  onClick={openCode}
                >
                  {t("student.enterCode")}
                </Button>
              ) : null
            }
          />
        </>
      )}
      {/* Outside the states above: it still says "confirmed" after the form has gone. */}
      <StudentCodeDialog
        isOpen={isCodeOpen}
        onOpenChange={setIsCodeOpen}
        email={sentTo ?? ""}
        avatarSeed={avatarSeed}
        onChangeEmail={() => {
          isChangingEmail.current = true
          setIsCodeOpen(false)
        }}
        onRestoreFocus={restoreFocus}
      />
    </StatusCard>
  )
}
