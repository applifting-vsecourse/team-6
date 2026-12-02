import type { ComponentProps } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LeaveKvintetDialog } from "./LeaveKvintetDialog"

const renderDialog = (props: Partial<ComponentProps<typeof LeaveKvintetDialog>> = {}) =>
  render(
    <LeaveKvintetDialog
      isOpen
      onOpenChange={vi.fn()}
      onConfirm={vi.fn()}
      isLeaving={false}
      isActiveKvintet={false}
      isLastMember={false}
      {...props}
    />,
  )

describe("LeaveKvintetDialog", () => {
  it("warns that leaving a forming kvintet resets the votes", () => {
    renderDialog()

    expect(screen.getByRole("heading", { name: "Leave the kvintet?" })).toBeInTheDocument()
    expect(screen.getByText(/everyone's votes are reset/i)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Leave kvintet" })).toHaveClass("bg-destructive")
  })

  it("says the others will see that you left an active kvintet", () => {
    renderDialog({ isActiveKvintet: true })

    expect(screen.getByRole("heading", { name: "Leave the kvintet?" })).toBeInTheDocument()
    expect(screen.getByText(/Others will see that you left/i)).toBeInTheDocument()
  })

  it.each([false, true])(
    "says the kvintet will be removed when the last member leaves (active: %s)",
    (isActiveKvintet) => {
      renderDialog({ isActiveKvintet, isLastMember: true })

      expect(
        screen.getByText("You're the only member, so the kvintet will be removed."),
      ).toBeInTheDocument()
      expect(screen.queryByText(/Others will see that you left/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/votes are reset/i)).not.toBeInTheDocument()
    },
  )

  it("closes on Cancel and leaves on the destructive button", async () => {
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()
    renderDialog({ onOpenChange, onConfirm })

    await userEvent.click(screen.getByRole("button", { name: "Leave kvintet" }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables both buttons while leaving", () => {
    renderDialog({ isLeaving: true })

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Leaving…" })).toBeDisabled()
  })
})
