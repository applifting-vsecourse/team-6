import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { OnboardingFrame } from "./OnboardingFrame"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const frame = (
  props: Partial<Omit<React.ComponentProps<typeof OnboardingFrame>, "children">> = {},
  answers: React.ReactNode = <p>answers</p>,
) => (
  <OnboardingFrame
    page="teach"
    seed="jana"
    title="What could you teach the others?"
    hint="Pick as many topics as you like."
    onContinue={vi.fn()}
    continueLabel="Continue"
    {...props}
  >
    {answers}
  </OnboardingFrame>
)

describe("OnboardingFrame", () => {
  it("puts the question in the bubble, the hint under it, and the answers below", () => {
    render(frame())

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "What could you teach the others?",
    )
    expect(screen.getByText("Pick as many topics as you like.")).toHaveClass(
      "text-muted-foreground",
    )
    expect(screen.getByText("answers")).toBeInTheDocument()
    expect(screen.getByText("You can change it any time in your profile.")).toBeInTheDocument()
  })

  it("keeps the avatar and its question in view under the header while the answers scroll", () => {
    render(frame())

    const guide = screen.getByRole("heading", { level: 1 }).closest(".sticky")
    expect(guide).not.toBeNull()
    expect(guide).toHaveClass("top-14", "bg-background")
    expect(guide).toContainElement(screen.getByRole("status"))
  })

  it("shrinks the bubble to the title on a phone once the guide is stuck, but keeps a red hint", () => {
    let report: IntersectionObserverCallback = vi.fn()
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe = vi.fn()
        disconnect = vi.fn()
        constructor(callback: IntersectionObserverCallback) {
          report = callback
        }
      },
    )
    const scrolledPast = [
      { isIntersecting: false, boundingClientRect: { top: -80 } },
    ] as unknown as IntersectionObserverEntry[]
    const { rerender } = render(frame())

    expect(screen.getByText("Pick as many topics as you like.")).not.toHaveClass("max-md:hidden")
    act(() => report(scrolledPast, {} as IntersectionObserver))
    expect(screen.getByText("Pick as many topics as you like.")).toHaveClass("max-md:hidden")

    rerender(frame({ error: { hint: "Pick at least one topic.", problem: "Pick a topic." } }))
    expect(screen.getByText("Pick at least one topic.")).not.toHaveClass("max-md:hidden")
    vi.unstubAllGlobals()
  })

  it("shows the progress of its page", () => {
    render(frame())

    expect(screen.queryByText("2 / 4")).not.toBeInTheDocument()
    expect(screen.getByRole("progressbar", { name: "Your profile" })).toBeInTheDocument()
  })

  it("has Back only when there is a page to go back to", async () => {
    const onBack = vi.fn()
    const { rerender } = render(frame())
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument()

    rerender(frame({ onBack }))
    await userEvent.click(screen.getByRole("button", { name: "Back" }))

    expect(onBack).toHaveBeenCalledOnce()
  })

  it("continues with the button and with Enter, as a form does", async () => {
    const onContinue = vi.fn()
    render(frame({ onContinue }, <input aria-label="field" />))

    await userEvent.click(screen.getByRole("button", { name: "Continue" }))
    await userEvent.type(screen.getByRole("textbox", { name: "field" }), "{Enter}")

    expect(onContinue).toHaveBeenCalledTimes(2)
  })

  it("turns the hint red and says it again next to Continue when an answer is missing", () => {
    render(
      frame({
        error: { hint: "This one we need.", problem: "Pick one." },
      }),
    )

    expect(screen.getByText("This one we need.")).toHaveClass("text-destructive")
    expect(screen.queryByText("Pick as many topics as you like.")).not.toBeInTheDocument()
    expect(screen.getByRole("alert")).toHaveTextContent("Pick one.")
    expect(
      screen.queryByText("You can change it any time in your profile."),
    ).not.toBeInTheDocument()
  })

  it("shows a failed save next to Continue", () => {
    render(frame({ saveError: "An unexpected error occurred." }))

    expect(screen.getByRole("alert")).toHaveTextContent("An unexpected error occurred.")
  })

  describe("with the phone's preview pill", () => {
    const pill = <p>the pill</p>
    const submit = () => screen.getByRole("button", { name: "Continue" })

    it("keeps Back, Continue and under them the pill together at the bottom", () => {
      render(frame({ pill }))

      const stack = screen.getByText("the pill").closest(".sticky")
      expect(stack).toHaveClass("bottom-0")
      expect(stack).toContainElement(submit())
      expect(
        submit().compareDocumentPosition(screen.getByText("the pill")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })

    it("puts a backdrop behind them only while answers lie underneath", () => {
      // Every box starts at 400: the answers are under the bar as long as they end below that.
      let answersBottom = 500
      const rect = vi
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(() => ({ top: 400, bottom: answersBottom }) as DOMRect)
      render(frame({ pill }))
      const stack = screen.getByText("the pill").closest(".sticky")

      expect(stack).toHaveClass("before:w-screen", "before:bg-background")
      // No box of their own: it would cut a frame out of the shapes in the page's corners.
      expect(submit().parentElement).not.toHaveClass("bg-background")

      answersBottom = 380
      fireEvent.scroll(window)

      expect(stack).not.toHaveClass("before:bg-background")
      rect.mockRestore()
    })

    it("lets them back into the page while the keyboard is open", () => {
      vi.stubGlobal("visualViewport", {
        height: window.innerHeight - 300,
        scale: 1,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })

      render(frame({ pill }))

      expect(screen.getByText("the pill").closest(".sticky")).toBeNull()
      // The question lets go too, so it cannot cover the field being typed in.
      expect(screen.getByRole("heading", { level: 1 }).closest(".sticky")).toBeNull()
      vi.unstubAllGlobals()
    })

    it("leaves the buttons in the page when there is no pill", () => {
      render(frame())

      expect(submit().closest(".sticky")).toBeNull()
    })
  })

  it("cannot be continued twice while it saves", () => {
    render(frame({ isSaving: true }))

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled()
  })
})
