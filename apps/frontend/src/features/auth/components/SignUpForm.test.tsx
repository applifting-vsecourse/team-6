import type { ComponentProps } from "react"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { toAuthError } from "@/lib/errorMessage"

import { SignUpForm } from "./SignUpForm"

type FormExtras = Partial<ComponentProps<typeof SignUpForm>>

async function renderForm(onSubmit = vi.fn(), extras: FormExtras = {}) {
  const rootRoute = createRootRoute()
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => (
      <SignUpForm
        isLoading={false}
        onSubmit={onSubmit}
        {...extras}
      />
    ),
  })
  // The link only gets an href when its target route exists.
  const codeOfConductRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/code-of-conduct",
  })
  const privacyRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/privacy",
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, codeOfConductRoute, privacyRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole("button", { name: "Create account" })
  return onSubmit
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Name"), "Jan Novák")
  await user.type(screen.getByLabelText("Username"), "jan")
  await user.type(screen.getByLabelText("Email"), "jan@novak.cz")
  await user.type(screen.getByLabelText("Password"), "password1")
  await user.type(screen.getByLabelText("Confirm password"), "password1")
}

describe("SignUpForm privacy notice", () => {
  it("links to it in a new tab, so what is typed stays, without asking for consent", async () => {
    await renderForm()

    const link = screen.getByRole("link", { name: "privacy notice" })
    expect(link).toHaveAttribute("href", "/privacy")
    expect(link).toHaveAttribute("target", "_blank")
    // The only checkbox is the one for the community rules.
    expect(screen.getAllByRole("checkbox")).toHaveLength(1)
  })
})

describe("SignUpForm code of conduct consent", () => {
  it("links to the code of conduct from the checkbox label", async () => {
    await renderForm()

    expect(screen.getByRole("link", { name: "community rules" })).toHaveAttribute(
      "href",
      "/code-of-conduct",
    )
  })

  it("cannot be submitted without ticking the checkbox", async () => {
    const user = userEvent.setup()
    const onSubmit = await renderForm()
    await fillRequiredFields(user)

    await user.click(screen.getByRole("button", { name: "Create account" }))

    expect(await screen.findByText("Please agree to the rules first.")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("submits the consent flag once the checkbox is ticked", async () => {
    const user = userEvent.setup()
    const onSubmit = await renderForm()
    await fillRequiredFields(user)

    await user.click(screen.getByRole("checkbox"))
    await user.click(screen.getByRole("button", { name: "Create account" }))

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ acceptCodeOfConduct: true })
  })
})

describe("SignUpForm password rules", () => {
  it("rejects passwords that do not match", async () => {
    const user = userEvent.setup()
    const onSubmit = await renderForm()
    await fillRequiredFields(user)
    await user.clear(screen.getByLabelText("Confirm password"))
    await user.type(screen.getByLabelText("Confirm password"), "different1")
    await user.click(screen.getByRole("checkbox"))

    await user.click(screen.getByRole("button", { name: "Create account" }))

    expect(await screen.findByText("Passwords must match")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("rejects passwords shorter than 8 characters", async () => {
    const user = userEvent.setup()
    const onSubmit = await renderForm()
    await fillRequiredFields(user)
    await user.clear(screen.getByLabelText("Password"))
    await user.clear(screen.getByLabelText("Confirm password"))
    await user.type(screen.getByLabelText("Password"), "short")
    await user.type(screen.getByLabelText("Confirm password"), "short")
    await user.click(screen.getByRole("checkbox"))

    await user.click(screen.getByRole("button", { name: "Create account" }))

    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe("SignUpForm username preview", () => {
  it("reports the username as it is typed", async () => {
    const user = userEvent.setup()
    const onUsernameChange = vi.fn()
    await renderForm(vi.fn(), { onUsernameChange })

    await user.type(screen.getByLabelText("Username"), "jana")

    expect(onUsernameChange).toHaveBeenLastCalledWith("jana")
    expect(screen.getByLabelText("Username")).toHaveValue("jana")
  })
})

describe("SignUpForm password focus", () => {
  it("tells the page when a password field has focus and when it loses it", async () => {
    const user = userEvent.setup()
    const onPasswordFocusChange = vi.fn()
    await renderForm(vi.fn(), { onPasswordFocusChange })

    await user.click(screen.getByLabelText("Password"))
    expect(onPasswordFocusChange).toHaveBeenLastCalledWith(true)

    await user.click(screen.getByLabelText("Confirm password"))
    expect(onPasswordFocusChange).toHaveBeenLastCalledWith(true)

    await user.click(screen.getByLabelText("Username"))
    expect(onPasswordFocusChange).toHaveBeenLastCalledWith(false)
  })

  it("does not report the other fields", async () => {
    const user = userEvent.setup()
    const onPasswordFocusChange = vi.fn()
    await renderForm(vi.fn(), { onPasswordFocusChange })

    await user.click(screen.getByLabelText("Username"))

    expect(onPasswordFocusChange).not.toHaveBeenCalledWith(true)
  })
})

describe("SignUpForm server errors", () => {
  const submitRejected = async (error: unknown) => {
    const user = userEvent.setup()
    const onSubmit = await renderForm(vi.fn().mockRejectedValue(error))
    await fillRequiredFields(user)
    await user.click(screen.getByRole("checkbox"))
    await user.click(screen.getByRole("button", { name: "Create account" }))
    return { user, onSubmit }
  }

  it.each([
    ["USERNAME_IS_ALREADY_TAKEN", "Username", "This username is already taken."],
    ["PASSWORD_TOO_LONG", "Password", "This password is too long."],
  ])("shows %s under its field and focuses it", async (code, label, message) => {
    await submitRejected(toAuthError({ code }))

    expect(await screen.findByText(message)).toBeVisible()
    expect(screen.getByLabelText(label)).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByLabelText(label)).toHaveFocus()
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })

  it("can be sent again after a rejected field, and clears the alert", async () => {
    const { user, onSubmit } = await submitRejected(toAuthError({ code: "SOMETHING_ELSE" }))
    expect(await screen.findByRole("alert")).toHaveTextContent("Sign up failed")

    onSubmit.mockResolvedValue(undefined)
    await user.click(screen.getByRole("button", { name: "Create account" }))

    expect(onSubmit).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole("alert")).not.toBeInTheDocument()
  })
})
