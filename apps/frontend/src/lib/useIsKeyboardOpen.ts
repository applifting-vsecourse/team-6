import { useSyncExternalStore } from "react"

// More than a browser's collapsing address bar takes, less than any on-screen keyboard.
const KEYBOARD_MIN_HEIGHT = 150

const isOpen = () => {
  const viewport = window.visualViewport
  // `scale` undoes pinch-zoom, which shrinks the visual viewport too.
  return viewport
    ? window.innerHeight - viewport.height * viewport.scale > KEYBOARD_MIN_HEIGHT
    : false
}

const subscribe = (notify: () => void) => {
  const viewport = window.visualViewport
  viewport?.addEventListener("resize", notify)
  return () => viewport?.removeEventListener("resize", notify)
}

/** Whether an on-screen keyboard covers part of the page. */
export function useIsKeyboardOpen(): boolean {
  return useSyncExternalStore(subscribe, isOpen, () => false)
}
