import { cn } from "@/lib/utils"

type VenuePhotoProps = {
  photoUrl: string | null
  /** Size and corners. */
  className?: string
}

/** A venue's photo, or the cup from Figma in the theme's colours. Decorative: the name is beside it. */
export function VenuePhoto({ photoUrl, className }: VenuePhotoProps) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        className={cn("shrink-0 bg-highlight-soft object-cover", className)}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-highlight-soft text-highlight",
        className,
      )}
    >
      <svg
        viewBox="0 0 88 88"
        fill="currentColor"
        className="h-full"
      >
        <rect
          x="21"
          y="62"
          width="46"
          height="5"
          rx="2.5"
        />
        <path d="M26 39C26 37.3431 27.3431 36 29 36H53C54.6569 36 56 37.3431 56 39V51C56 57.0751 51.0751 62 45 62H37C30.9249 62 26 57.0751 26 51V39Z" />
        <circle
          cx="57"
          cy="47"
          r="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
        />
        <rect
          x="33"
          y="20"
          width="3.5"
          height="11"
          rx="1.75"
        />
        <rect
          x="42"
          y="16"
          width="3.5"
          height="11"
          rx="1.75"
        />
        <rect
          x="51"
          y="20"
          width="3.5"
          height="11"
          rx="1.75"
        />
      </svg>
    </span>
  )
}
