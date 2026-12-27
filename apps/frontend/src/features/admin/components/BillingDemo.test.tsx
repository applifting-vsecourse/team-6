import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { beforeEach, describe, expect, it, vi } from "vitest"

import i18n from "@/i18n"
import { api } from "@/lib/api-client"

import { BillingDemo } from "./BillingDemo"

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))

const renderSection = (accounts: object[]) => {
  vi.mocked(api.get).mockReturnValue({ json: () => Promise.resolve(accounts) } as never)
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BillingDemo />
    </QueryClientProvider>,
  )
}

describe("BillingDemo", () => {
  beforeEach(() => vi.clearAllMocks())

  it("turns the demo on for an account by e-mail", async () => {
    renderSection([])
    expect(await screen.findByText(/No demo accounts/)).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText("Account e-mail"), "jana")
    await userEvent.click(screen.getByRole("button", { name: "Turn on" }))
    expect(screen.getByLabelText("Account e-mail")).toBeInvalid()
    expect(api.post).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText("Account e-mail"), "@example.com")
    await userEvent.click(screen.getByRole("button", { name: "Turn on" }))
    expect(api.post).toHaveBeenCalledWith("admin/billing-demo", {
      json: { email: "jana@example.com" },
    })
  })

  it.each([
    [{ code: "billing_demo_account_not_found" }, "There is no account with this e-mail."],
    [
      { code: "validation_failed", errors: [{ field: "email", code: "maxLength" }] },
      i18n.t("validation.maxLength"),
    ],
  ])("shows what the server refuses under the field: %o", async (data, message) => {
    vi.mocked(api.post).mockRejectedValue(
      Object.assign(Object.create(HTTPError.prototype) as HTTPError, { data }),
    )
    renderSection([])

    await userEvent.type(screen.getByLabelText("Account e-mail"), "nobody@example.com")
    await userEvent.click(screen.getByRole("button", { name: "Turn on" }))

    await vi.waitFor(() =>
      expect(screen.getByLabelText("Account e-mail")).toHaveAccessibleDescription(message),
    )
  })

  it("turns it off", async () => {
    renderSection([{ id: "u1", email: "jana@example.com" }])

    await userEvent.click(
      await screen.findByRole("button", { name: "Turn off for jana@example.com" }),
    )

    expect(api.delete).toHaveBeenCalledWith("admin/billing-demo/u1")
  })
})
