import { vi } from "vitest"

/** jsdom has no `matchMedia`: make every media query answer `isMatching` (restore with `vi.unstubAllGlobals`). */
export function stubMatchMedia(isMatching: boolean) {
  vi.stubGlobal(
    "matchMedia",
    (query: string): MediaQueryList =>
      ({
        matches: isMatching,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }) as unknown as MediaQueryList,
  )
}
