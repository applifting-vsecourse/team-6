import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { StudentStatusSection } from "./StudentStatusSection"

const { apiGet, apiPost } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPost: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet, post: apiPost } }))

// The gaze driver needs browser APIs jsdom lacks (matchMedia, ResizeObserver).
vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const json = (body: unknown) => ({ json: () => Promise.resolve(body) })

const renderSection = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <StudentStatusSection avatarSeed="jana" />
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
    expect(screen.getByText("Confirmed")).toBeInTheDocument()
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

  it("asks an expired student to confirm again", async () => {
    apiGet.mockReturnValue(
      json({ status: "expired", domain: "muni.cz", verifiedUntil: "2026-01-01T10:00:00.000Z" }),
    )
    renderSection()

    expect(await screen.findByText(/ran out on/)).toBeInTheDocument()
    expect(screen.getByText("Expired")).toBeInTheDocument()
    expect(screen.getByLabelText("University e-mail")).toBeInTheDocument()
  })

  it("shows no pill before the first confirmation and says what is stored at the field", async () => {
    apiGet.mockReturnValue(json({ status: "none", domain: null, verifiedUntil: null }))
    const { container } = renderSection()

    expect(await screen.findByLabelText("University e-mail")).toHaveAccessibleDescription(
      /We keep only your university's domain/,
    )
    expect(container.querySelector("[data-slot=badge]")).not.toBeInTheDocument()
  })
})

const none = { status: "none", domain: null, verifiedUntil: null }
const verified = {
  status: "verified",
  domain: "vse.cz",
  verifiedUntil: "2027-12-10T10:00:00.000Z",
}
const SEND = "me/student/email"
const CONFIRM = "me/student/email/confirm"

const codeInvalid = () =>
  Object.assign(
    new HTTPError(new Response(null, { status: 400 }), new Request("http://api.test"), {} as never),
    { data: { code: "student_code_invalid" } },
  )

const postsTo = (path: string) => apiPost.mock.calls.filter(([to]) => to === path)

describe("StudentStatusSection code dialog", () => {
  let confirm: () => unknown

  beforeEach(() => {
    vi.resetAllMocks()
    confirm = () => json(verified)
    apiGet.mockReturnValue(json(none))
    apiPost.mockImplementation((path: string) => (path === CONFIRM ? confirm() : Promise.resolve()))
  })

  /** Asks for a code; from here on nothing is clicked unless a test does it. */
  const openDialog = async () => {
    const user = userEvent.setup()
    renderSection()
    await user.type(await screen.findByLabelText("University e-mail"), "jan@vse.cz")
    await user.click(screen.getByRole("button", { name: "Send code" }))
    const dialog = within(
      await screen.findByRole("dialog", { name: "Check your university e-mail" }),
    )
    return { user, dialog, code: dialog.getByLabelText("Code from the e-mail") }
  }

  it("opens after sending and says where the code went", async () => {
    const { dialog } = await openDialog()

    expect(dialog.getByText(/6-digit code to jan@vse\.cz/)).toBeInTheDocument()
    expect(apiPost).toHaveBeenCalledWith(SEND, { json: { email: "jan@vse.cz" } })
  })

  it("takes typing and deleting like one text field, without a click into any box", async () => {
    const { user, dialog, code } = await openDialog()

    expect(dialog.getAllByRole("textbox")).toEqual([code])
    expect(code).toHaveFocus()
    await user.keyboard("123456")
    expect(code).toHaveValue("123456")
    await user.keyboard("{Backspace}{Backspace}78")
    expect(code).toHaveValue("123478")

    expect(postsTo(CONFIRM)).toHaveLength(0)
    await user.keyboard("{Enter}")
    expect(apiPost).toHaveBeenCalledWith(CONFIRM, { json: { code: "123478" } })
  })

  it("confirms a pasted code, says Kvintet is free and shows the new status", async () => {
    const { user, dialog } = await openDialog()

    await user.paste("123 456")
    await user.click(dialog.getByRole("button", { name: "Confirm" }))

    const done = within(
      await screen.findByRole("dialog", { name: "You're confirmed as a student" }),
    )
    expect(apiPost).toHaveBeenCalledWith(CONFIRM, { json: { code: "123456" } })
    expect(done.getByText(/Kvintet is now free for you/)).toBeInTheDocument()
    expect(done.getByText(/Confirmed through vse\.cz, valid until/)).toBeInTheDocument()
    expect(done.getByRole("button", { name: "Done" })).toHaveFocus()

    await user.click(done.getByRole("button", { name: "Done" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
    expect(screen.getByText(/Confirmed through vse\.cz/)).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Student status" })).toHaveFocus()
  })

  it("asks for all six digits before asking the server", async () => {
    const { user, dialog } = await openDialog()

    await user.keyboard("123{Enter}")

    expect(await dialog.findByText("The code has 6 digits.")).toBeInTheDocument()
    expect(postsTo(CONFIRM)).toHaveLength(0)
  })

  it("explains a wrong code next to the digits, which stay to be corrected", async () => {
    confirm = () => ({ json: () => Promise.reject(codeInvalid()) })
    const { user, dialog, code } = await openDialog()

    await user.keyboard("123456{Enter}")

    expect(await dialog.findByText(/The code is wrong or has expired/)).toBeInTheDocument()
    expect(code).toHaveValue("123456")
    expect(code).toBeInvalid()
    expect(code).toHaveAccessibleDescription(/The code is wrong or has expired/)

    confirm = () => json(verified)
    await user.keyboard("{Backspace}")
    // Correcting it is not a new mistake: no complaint about a code that is still being typed.
    expect(dialog.queryByRole("alert")).not.toBeInTheDocument()
    await user.keyboard("7{Enter}")
    expect(await screen.findByText(/Kvintet is now free for you/)).toBeInTheDocument()
  })

  it("sends a new code and empties the field for it", async () => {
    const { user, dialog, code } = await openDialog()

    await user.keyboard("123")
    await user.click(dialog.getByRole("button", { name: "Send a new code" }))

    await waitFor(() => expect(code).toHaveValue(""))
    expect(code).toHaveFocus()
    expect(postsTo(SEND)).toHaveLength(2)
  })

  it("can be closed and opened again without sending another code", async () => {
    const { user, dialog } = await openDialog()

    await user.click(dialog.getByRole("button", { name: "Cancel" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
    const reopen = screen.getByRole("button", { name: "Enter the code" })
    expect(reopen).toHaveFocus()
    await user.click(reopen)

    expect(await screen.findByLabelText("Code from the e-mail")).toHaveFocus()
    expect(postsTo(SEND)).toHaveLength(1)
  })

  it("goes back to the e-mail for another address", async () => {
    const { user, dialog } = await openDialog()

    await user.click(dialog.getByRole("button", { name: "Use another address" }))

    const email = screen.getByLabelText("University e-mail")
    await waitFor(() => expect(email).toHaveFocus())
    await user.keyboard("eva@cuni.cz")
    expect(email).toHaveValue("eva@cuni.cz")
  })
})
