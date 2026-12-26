import type { ReactNode } from "react"

/** One titled part of the privacy notice, under a hairline. */
export function PrivacySection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border-t border-border pt-5 md:pt-6">
      <h2 className="text-h3">{title}</h2>
      {children}
    </section>
  )
}
