import type { ReactNode } from "react"

import { CornerBackground } from "@/components/CornerBackground"
import { Footer } from "@/components/Footer"

type PageLayoutProps = {
  header: ReactNode
  children: ReactNode
}

/** App chrome shared by every page: header, content, footer. */
export function PageLayout({ header, children }: PageLayoutProps) {
  return (
    <div className="flex min-h-svh flex-col">
      {header}
      <main className="relative isolate flex-1 overflow-clip">
        <CornerBackground />
        {children}
      </main>
      <Footer />
    </div>
  )
}
