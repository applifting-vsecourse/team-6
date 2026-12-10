import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { DeleteAccountSection } from "./DeleteAccountSection"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const mockDelete = vi.fn()
vi.mock("@/features/account/hooks/useDeleteAccount", () => ({
  useDeleteAccount: () => ({ mutate: mockDelete, isPending: false }),
}))

const openDialog = async () => {
  render(<DeleteAccountSection avatarSeed="jana" />)
  expect(screen.getByText("Removes everything. Can't be undone.")).toBeInTheDocument()
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole("button", { name: "Delete account" }))
  return screen.getByRole("dialog")
}

describe("DeleteAccountSection", () => {
  beforeEach(() => vi.clearAllMocks())

  it("asks first and deletes the account once confirmed", async () => {
    const dialog = await openDialog()

    expect(within(dialog).getByText(/Are you sure you want to delete/)).toBeInTheDocument()
    expect(dialog.querySelector("[data-slot=avatar]")).toBeInTheDocument()
    expect(mockDelete).not.toHaveBeenCalled()
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete account" }))

    expect(mockDelete).toHaveBeenCalledOnce()
  })

  it("closes on cancel without deleting anything", async () => {
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(mockDelete).not.toHaveBeenCalled()
  })
})
