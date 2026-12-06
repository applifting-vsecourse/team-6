import { useEffect, useSyncExternalStore } from "react"

// Several dialogs can be mounted at once; the variables go away only with the last one.
let activeUsers = 0

function update(viewport: VisualViewport) {
  const root = document.documentElement.style
  // Pinch-zoom shrinks the visual viewport too, but that is not a keyboard: ignore it.
  const isZoomed = viewport.scale !== 1
  const height = isZoomed ? window.innerHeight : viewport.height
  root.setProperty("--vv-height", `${height}px`)
  root.setProperty(
    "--keyboard-inset",
    `${isZoomed ? 0 : Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)}px`,
  )
}

/**
 * Mirrors the visual viewport into CSS variables while mounted. Mobile browsers keep the layout
 * viewport full height when the keyboard opens, so `fixed` sheets would sit behind it.
 * `--vv-height`: visible height; `--keyboard-inset`: space covered by the keyboard.
 */
export function useVisualViewportVars() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return

    const handleChange = () => update(viewport)
    activeUsers += 1
    handleChange()
    viewport.addEventListener("resize", handleChange)
    viewport.addEventListener("scroll", handleChange)
    return () => {
      viewport.removeEventListener("resize", handleChange)
      viewport.removeEventListener("scroll", handleChange)
      activeUsers -= 1
      if (activeUsers === 0) {
        document.documentElement.style.removeProperty("--vv-height")
        document.documentElement.style.removeProperty("--keyboard-inset")
      }
    }
  }, [])
}

// A browser bar sliding in or out also resizes the visual viewport; a keyboard takes far more.
const KEYBOARD_MIN_PX = 150

/**
 * The page's height with the browser bars shown and no keyboard (`100svh`). iOS 26 Safari shrinks
 * `innerHeight` along with the visual viewport when the keyboard opens, so that alone can't tell.
 * Measured with a throwaway element, and only when the viewport resizes: the snapshot below runs
 * on every render and must not touch the DOM.
 */
let smallViewportHeight = 0

const measureSmallViewportHeight = () => {
  const probe = document.createElement("div")
  probe.setAttribute("aria-hidden", "true")
  probe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none"
  document.body.appendChild(probe)
  smallViewportHeight = probe.offsetHeight
  probe.remove()
}

const subscribeToViewport = (notify: () => void) => {
  const viewport = window.visualViewport
  const handleResize = () => {
    measureSmallViewportHeight()
    notify()
  }
  measureSmallViewportHeight()
  viewport?.addEventListener("resize", handleResize)
  return () => viewport?.removeEventListener("resize", handleResize)
}

const isKeyboardOpen = () => {
  const viewport = window.visualViewport
  if (viewport?.scale !== 1) return false
  return Math.max(window.innerHeight, smallViewportHeight) - viewport.height > KEYBOARD_MIN_PX
}

/**
 * Whether the on-screen keyboard covers part of the page. Read from the visual viewport, not from
 * focus: a layout that follows focus would move a button away between its press and its click.
 */
export function useIsKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribeToViewport, isKeyboardOpen, () => false)
}
