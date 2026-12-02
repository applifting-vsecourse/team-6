import { useLayoutEffect, useState } from "react"

/** Whether a line clamp cuts text off, which depends on the element's width. */
export function useIsClamped(text: string, isExpanded: boolean) {
  // State, not a ref: the measured element may be replaced when its wrapper changes.
  const [element, ref] = useState<HTMLElement | null>(null)
  const [isClamped, setIsClamped] = useState(false)

  useLayoutEffect(() => {
    if (!element || isExpanded) return
    const measure = () => setIsClamped(element.scrollHeight > element.clientHeight)
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element, text, isExpanded])

  return { ref, isClamped }
}
