import type { ReactNode } from "react"

import { PageLayout } from "@/components/PageLayout"

import { NotFoundContent } from "./NotFoundContent"

type NotFoundProps = {
  /** The app header; passed in so `components/` doesn't import from `features/auth`. */
  header: ReactNode
}

/** The 404 with its own chrome, for unknown URLs that no layout route claims. */
export function NotFound({ header }: NotFoundProps) {
  return (
    <PageLayout header={header}>
      <NotFoundContent />
    </PageLayout>
  )
}
