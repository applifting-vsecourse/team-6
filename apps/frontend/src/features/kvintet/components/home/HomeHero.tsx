import { useId, type ReactNode } from "react"

import { cn } from "@/lib/utils"

type HomeHeroProps = {
  eyebrow: string
  isEyebrowDestructive?: boolean
  title: string
  /** `h1` where the hero is the page's own heading. */
  titleAs?: "h1" | "h2"
  /** Another size or line clamp than Home's. */
  titleClassName?: string
  /** Text under the title (chips, a sentence, a list). */
  children?: ReactNode
  /** Buttons and links; the first one is the main action. */
  actions?: ReactNode
  /** The picture: a cover, or a `HeroPanel` with a blobatar. */
  media: ReactNode
}

/**
 * The one big block of Home (Figma H2, "your kvintet is forming/active", H1, H6): text on the
 * left and a picture on the right from `md`, the picture on top on a phone. One card; what
 * belongs under it goes in `InfoBlocks`, never in a card of its own.
 */
export function HomeHero({
  eyebrow,
  isEyebrowDestructive = false,
  title,
  titleAs: Title = "h2",
  titleClassName,
  children,
  actions,
  media,
}: HomeHeroProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      // Figma: 1200 x 380, the text 560 wide and the picture 640.
      className="grid min-w-0 overflow-hidden rounded-lg border border-border bg-card md:min-h-95 md:grid-cols-[minmax(0,7fr)_minmax(0,8fr)]"
    >
      <div className="order-2 flex min-w-0 flex-col justify-center gap-3 p-5 md:order-1 md:px-9 md:py-8">
        <p
          className={cn(
            "font-mono text-meta font-medium tracking-meta uppercase",
            isEyebrowDestructive ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {eyebrow}
        </p>
        <Title
          id={titleId}
          className={cn(
            "line-clamp-2 text-h1-mobile font-semibold wrap-anywhere text-foreground md:text-h1",
            titleClassName,
          )}
        >
          {title}
        </Title>
        {children}
        {actions ? <div className="flex flex-wrap items-center gap-3 pt-1">{actions}</div> : null}
      </div>
      <div className="order-1 min-w-0 md:order-2">{media}</div>
    </section>
  )
}

/** A quiet sky-coloured panel for the hero when there is no cover (an unfinished profile, an error). */
export function HeroPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn("grid h-full min-h-48 place-items-center bg-secondary md:min-h-72", className)}
    >
      {children}
    </div>
  )
}
