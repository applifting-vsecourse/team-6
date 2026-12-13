import { useEffect, useRef, useState } from "react"

// The header is 3.5rem tall below `md`, which is where this is used.
const HEADER_HEIGHT_PX = 56

/** True once the element on `ref` has scrolled up out of sight under the sticky header. */
export function useScrolledPast() {
  const ref = useRef<HTMLDivElement>(null)
  const [isPast, setIsPast] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) =>
        // Compared with the header's edge: that is where the element stops intersecting, and an
        // element shorter than the header has not yet reached 0 there.
        setIsPast(
          Boolean(
            entry && !entry.isIntersecting && entry.boundingClientRect.top < HEADER_HEIGHT_PX,
          ),
        ),
      { rootMargin: `-${HEADER_HEIGHT_PX}px 0px 0px 0px` },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return { ref, isPast }
}
