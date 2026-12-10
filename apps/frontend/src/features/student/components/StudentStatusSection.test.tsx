import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { StudentStatusSection } from "./StudentStatusSection"

const { apiGet, apiPost } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPost: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet, post: apiPost } }))

const json = (body: unknown) => ({ json: () => Promise.resolve(body) })

const renderSection = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <StudentStatusSection />
    </QueryClientProvider>,
  )

describe("StudentStatusSection", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it("shows until when a verified student is confirmed, with no form", async () => {
    apiGet.mockReturnValue(
      json({ status: "verified", domain: "cuni.cz", verifiedUntil: "2027-12-10T10:00:00.000Z" }),
    )
    renderSection()

    expect(await screen.findByText(/Confirmed through cuni\.cz, valid until/)).toBeInTheDocument()
    expect(screen.queryByLabelText("University e-mail")).not.toBeInTheDocument()
  })

  it("checks the address on the client before asking the server", async () => {
    const user = userEvent.setup()
    apiGet.mockReturnValue(json({ status: "none", domain: null, verifiedUntil: null }))
    renderSection()

    await user.click(await screen.findByRole("button", { name: "Send code" }))

    expect(await screen.findByText("Enter your university e-mail.")).toBeInTheDocument()
    expect(apiPost).not.toHaveBeenCalled()
  })

  it("sends a code, then confirms it and shows the new status", async () => {
    const user = userEvent.setup()
    apiGet.mockReturnValue(json({ status: "none", domain: null, verifiedUntil: null }))
    apiPost.mockImplementation((path: string) =>
      path === "me/student/email"
        ? Promise.resolve()
        : json({
            status: "verified",
            domain: "vse.cz",
            verifiedUntil: "2027-12-10T10:00:00.000Z",
          }),
    )
    renderSection()

    await user.type(await screen.findByLabelText("University e-mail"), "jan@vse.cz")
    await user.click(screen.getByRole("button", { name: "Send code" }))
    await user.type(await screen.findByLabelText("Code from the e-mail"), "123456")
    await user.click(screen.getByRole("button", { name: "Confirm" }))

    expect(await screen.findByText(/Confirmed through vse\.cz/)).toBeInTheDocument()
    expect(apiPost).toHaveBeenCalledWith("me/student/email", { json: { email: "jan@vse.cz" } })
    expect(apiPost).toHaveBeenCalledWith("me/student/email/confirm", { json: { code: "123456" } })
  })

  it("asks an expired student to confirm again", async () => {
    apiGet.mockReturnValue(
      json({ status: "expired", domain: "muni.cz", verifiedUntil: "2026-01-01T10:00:00.000Z" }),
    )
    renderSection()

    expect(await screen.findByText(/ran out on/)).toBeInTheDocument()
    expect(screen.getByLabelText("University e-mail")).toBeInTheDocument()
  })
})
