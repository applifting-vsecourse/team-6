import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, renderHook, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"
import { closePaywall, usePaywallOpen } from "@/lib/paywall"

import { StartKvintetDialog } from "@/features/kvintet/components/StartKvintetDialog"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))
vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), post: vi.fn() } }))

const reference = {
  cities: [],
  tags: [],
  categories: [
    { slug: "software-development" },
    { slug: "business" },
    { slug: "languages" },
    { slug: "leisure" },
  ],
}

const typeTopicAndDescription = async () => {
  await userEvent.type(screen.getByLabelText("What do you want to talk about"), "Topic")
  await userEvent.type(screen.getByLabelText("Description"), "We talk together.")
}

const onOpenChange = vi.fn()

const renderDialog = (avatarSeed: string | undefined = "jana") =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <StartKvintetDialog
        isOpen
        avatarSeed={avatarSeed}
        onOpenChange={onOpenChange}
      />
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.get).mockReturnValue({ json: () => Promise.resolve(reference) } as never)
  vi.mocked(api.post).mockResolvedValue(undefined as never)
})

describe("StartKvintetDialog", () => {
  it("asks someone without access to subscribe before showing the form", async () => {
    vi.mocked(api.get).mockImplementation(
      (path) =>
        ({
          json: () => Promise.resolve(path === "me/billing" ? { hasAccess: false } : reference),
        }) as never,
    )
    const paywall = renderHook(() => usePaywallOpen())

    renderDialog()

    await waitFor(() => expect(paywall.result.current).toBe(true))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    closePaywall()
  })

  it("offers the categories as chips and sends the chosen ones as a list", async () => {
    renderDialog()
    await typeTopicAndDescription()

    const group = screen.getByRole("group", { name: "Categories (1–3)" })
    expect(
      within(group)
        .getAllByRole("button")
        .map((chip) => chip.textContent),
    ).toEqual(["Software development", "Business", "Languages", "Leisure"])
    await userEvent.click(within(group).getByRole("button", { name: "Languages" }))
    expect(within(group).getByRole("button", { name: "Languages" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    await userEvent.click(screen.getByRole("button", { name: "Start a kvintet" }))

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("kvintets", {
        json: { title: "Topic", categorySlugs: ["languages"], description: "We talk together." },
      }),
    )
  })

  it("lets you pick up to three categories and disables the rest", async () => {
    renderDialog()
    await typeTopicAndDescription()

    const group = screen.getByRole("group", { name: "Categories (1–3)" })
    for (const name of ["Software development", "Business", "Languages"]) {
      await userEvent.click(within(group).getByRole("button", { name }))
    }
    expect(within(group).getByRole("button", { name: "Leisure" })).toBeDisabled()

    // A chosen chip can still be unpressed, which frees the others again.
    await userEvent.click(within(group).getByRole("button", { name: "Business" }))
    expect(within(group).getByRole("button", { name: "Leisure" })).toBeEnabled()
    await userEvent.click(within(group).getByRole("button", { name: "Leisure" }))
    await userEvent.click(screen.getByRole("button", { name: "Start a kvintet" }))

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("kvintets", {
        json: {
          title: "Topic",
          categorySlugs: ["software-development", "languages", "leisure"],
          description: "We talk together.",
        },
      }),
    )
  })

  it("asks for at least one category", async () => {
    renderDialog()
    await typeTopicAndDescription()

    await userEvent.click(screen.getByRole("button", { name: "Start a kvintet" }))

    expect(await screen.findByText("Choose a category")).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it("asks for a description", async () => {
    renderDialog()
    await userEvent.type(screen.getByLabelText("What do you want to talk about"), "Topic")
    await userEvent.click(screen.getByRole("button", { name: "Languages" }))
    await userEvent.type(screen.getByLabelText("Description"), "   ")

    await userEvent.click(screen.getByRole("button", { name: "Start a kvintet" }))

    expect(await screen.findByText("Describe what the kvintet is about")).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it("asks for at least 10 characters in the description", async () => {
    renderDialog()
    await userEvent.type(screen.getByLabelText("What do you want to talk about"), "Topic")
    await userEvent.click(screen.getByRole("button", { name: "Languages" }))
    await userEvent.type(screen.getByLabelText("Description"), "Too short")

    await userEvent.click(screen.getByRole("button", { name: "Start a kvintet" }))

    expect(
      await screen.findByText("The description must be at least 10 characters"),
    ).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it("counts the description's characters, stops at 280 and turns red there", async () => {
    renderDialog()
    const description = screen.getByLabelText("Description")

    expect(screen.getByText("0 / 280")).not.toHaveClass("text-destructive")
    await userEvent.click(description)
    await userEvent.paste("a".repeat(279))
    expect(screen.getByText("279 / 280")).not.toHaveClass("text-destructive")
    expect(description).not.toHaveClass("border-destructive")

    await userEvent.paste("bcd")
    expect(description).toHaveValue(`${"a".repeat(279)}b`)
    expect(screen.getByText("280 / 280")).toHaveClass("text-destructive")
    expect(description).toHaveClass("border-destructive")
  })

  describe("when the server refuses", () => {
    const submitRejected = async (data: unknown) => {
      vi.mocked(api.post).mockRejectedValue(
        Object.assign(Object.create(HTTPError.prototype) as HTTPError, { data }),
      )
      renderDialog()
      await typeTopicAndDescription()
      await userEvent.click(await screen.findByRole("button", { name: "Languages" }))
      await userEvent.click(screen.getByRole("button", { name: "Start a kvintet" }))
    }

    it("shows a rejected category under the picker, not in the alert", async () => {
      await submitRejected({
        code: "validation_failed",
        errors: [{ field: "categorySlugs", code: "isIn" }],
      })

      const message = await screen.findByText("This option is not available")
      const picker = screen.getByRole("group", { name: "Categories (1–3)" })
      expect(picker).toHaveAttribute("aria-invalid", "true")
      expect(picker.getAttribute("aria-describedby")).toContain(message.id)
      expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    })

    it("keeps an error about no field in the alert", async () => {
      await submitRejected({ code: "already_in_kvintet" })

      expect(await screen.findByRole("alert")).toHaveTextContent("You are already in a kvintet.")
    })
  })

  it("explains what the others will see, and shows the person starting it", () => {
    renderDialog()

    expect(
      screen.getByText("You'll be its first member. Others join by topic."),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "Others will see the topic, the description and your role. Your name only once the kvintet starts.",
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole("dialog").querySelector("[data-slot='avatar']")).not.toBeNull()
  })

  it("has no avatar when nobody is signed in", () => {
    renderDialog("")

    expect(screen.getByRole("dialog").querySelector("[data-slot='avatar']")).toBeNull()
  })

  describe("closing", () => {
    const topic = () => screen.getByLabelText("What do you want to talk about")

    it("closes an untouched form at once", async () => {
      renderDialog()

      await userEvent.keyboard("{Escape}")

      expect(onOpenChange).toHaveBeenCalledWith(false)
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    })

    it.each([
      ["Esc", () => userEvent.keyboard("{Escape}")],
      [
        "a click outside",
        () => userEvent.click(document.querySelector("[data-slot=dialog-overlay]")!),
      ],
    ])("asks before %s throws a draft away, and keeps it", async (_, close) => {
      renderDialog()
      await userEvent.type(topic(), "Topic")

      await close()

      const question = await screen.findByRole("alertdialog", { name: "Discard this kvintet?" })
      expect(onOpenChange).not.toHaveBeenCalled()
      await userEvent.click(within(question).getByRole("button", { name: "Keep writing" }))

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
      expect(onOpenChange).not.toHaveBeenCalled()
      expect(topic()).toHaveValue("Topic")
    })

    it("throws the draft away once confirmed", async () => {
      renderDialog()
      await userEvent.type(topic(), "Topic")
      await userEvent.keyboard("{Escape}")

      await userEvent.click(await screen.findByRole("button", { name: "Discard" }))

      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
      expect(topic()).toHaveValue("")
    })

    it("does not ask when Cancel is pressed", async () => {
      renderDialog()
      await userEvent.type(topic(), "Topic")

      await userEvent.click(screen.getByRole("button", { name: "Cancel" }))

      expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    })
  })

  describe("focus on open", () => {
    const stubPhone = (isPhone: boolean) =>
      vi.stubGlobal("matchMedia", () => ({
        matches: isPhone,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))

    afterEach(() => vi.unstubAllGlobals())

    it("keeps the keyboard closed on a phone by focusing the dialog, not the topic", async () => {
      stubPhone(true)
      renderDialog()

      const dialog = await screen.findByRole("dialog")
      await waitFor(() => expect(dialog).toHaveFocus())
      expect(screen.getByLabelText("What do you want to talk about")).not.toHaveFocus()
    })

    it("focuses the topic on larger screens", async () => {
      stubPhone(false)
      renderDialog()

      await waitFor(() =>
        expect(screen.getByLabelText("What do you want to talk about")).toHaveFocus(),
      )
    })
  })
})
