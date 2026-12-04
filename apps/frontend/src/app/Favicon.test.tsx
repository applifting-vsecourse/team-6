import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query"
import { act, render, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { Favicon } from "@/app/Favicon"
import { authKeys } from "@/lib/auth-keys"
import { faviconHref } from "@/lib/favicon"

// The query itself is not under test (it would call the network); the cache is. Like the real one,
// the stand-in creates its cache entry while Favicon renders.
vi.mock("@/features/auth/hooks/useSession", () => ({
  useSession: () => {
    useQuery({ queryKey: ["auth", "session"], queryFn: () => null, enabled: false })
    return { user: null }
  },
}))

const svgLinks = () => document.querySelectorAll('link[rel="icon"][type="image/svg+xml"]')
const iconHref = () => svgLinks()[0]?.getAttribute("href")

const signedIn = (username: string) => ({
  user: { id: "u1", email: "a@b.cz", name: "A", username },
})

describe("Favicon", () => {
  let queryClient: QueryClient
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  // The cache's news reach React a tick later, so the swap is awaited.
  const signIn = async (username: string) => {
    await act(async () => {
      queryClient.setQueryData(authKeys.session(), signedIn(username))
      await new Promise((resolve) => setTimeout(resolve))
    })
  }

  beforeEach(() => {
    queryClient = new QueryClient()
    document.head.innerHTML = '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />'
  })
  afterEach(() => {
    document.head.innerHTML = ""
  })

  // Issue #243: "Cannot update a component (Favicon) while rendering a different component".
  // Keep it first: React prints that warning once per file.
  it("does not set state while rendering when the session query is created anew", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined)
    const view = render(<Favicon />, { wrapper })
    await signIn("petr")

    // Sign-in clears the cache; the next render builds the session query again.
    act(() => {
      queryClient.clear()
    })
    view.rerender(<Favicon />)
    await waitFor(() => expect(iconHref()).toBe(faviconHref("jana")))

    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it("is the yellow mascot while nobody is signed in or has a username", async () => {
    render(<Favicon />, { wrapper })
    expect(iconHref()).toBe(faviconHref("jana"))

    await signIn("")
    expect(iconHref()).toBe(faviconHref("jana"))
  })

  it("swaps in a new link element, because Chrome ignores an edited href", async () => {
    render(<Favicon />, { wrapper })
    const before = svgLinks()[0]

    await signIn("petr")

    expect(svgLinks()).toHaveLength(1)
    expect(svgLinks()[0]).not.toBe(before)
  })

  it("follows the person live, with no re-render and no reload", async () => {
    render(<Favicon />, { wrapper })

    await signIn("petr")
    expect(iconHref()).toBe(faviconHref("petr"))

    // What sign-out (and sign-in, and sign-up) does to the cache.
    act(() => {
      queryClient.clear()
    })
    await waitFor(() => expect(iconHref()).toBe(faviconHref("jana")))

    await signIn("eva")
    expect(iconHref()).toBe(faviconHref("eva"))
  })
})
