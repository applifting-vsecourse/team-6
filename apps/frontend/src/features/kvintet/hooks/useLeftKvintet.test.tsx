import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, renderHook, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useLeftKvintet } from "@/features/kvintet/hooks/useLeftKvintet"

const setup = () => {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { wrapper }
}

describe("useLeftKvintet", () => {
  it("starts without a kvintet you left", () => {
    const { wrapper } = setup()

    expect(renderHook(() => useLeftKvintet(), { wrapper }).result.current.title).toBeNull()
  })

  // Issue #243: a query with no queryFn is reported by TanStack Query as a console error.
  it("mounts without a console error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined)
    const { wrapper } = setup()

    renderHook(() => useLeftKvintet(), { wrapper })

    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })

  it("hands the title to a hook that mounts later on the same client", async () => {
    const { wrapper } = setup()
    const first = renderHook(() => useLeftKvintet(), { wrapper })

    void act(() => {
      first.result.current.remember("From Excel to Python")
    })

    const second = renderHook(() => useLeftKvintet(), { wrapper })
    expect(second.result.current.title).toBe("From Excel to Python")
    // The hook that was already mounted hears about it too.
    await waitFor(() => expect(first.result.current.title).toBe("From Excel to Python"))
  })

  it("forgets it on clear", async () => {
    const { wrapper } = setup()
    const hook = renderHook(() => useLeftKvintet(), { wrapper })
    void act(() => {
      hook.result.current.remember("Excel")
    })
    await waitFor(() => expect(hook.result.current.title).toBe("Excel"))

    void act(() => {
      hook.result.current.clear()
    })

    await waitFor(() => expect(hook.result.current.title).toBeNull())
  })
})
