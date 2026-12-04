import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { MemberTags } from "@/features/kvintet/components/MemberTags"

// Unknown slugs show as themselves, so made-up ones need no translation.
const many = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`)

const renderTags = (tags: { teach?: string[]; learn?: string[]; interests?: string[] } = {}) =>
  render(
    <MemberTags
      teach={[]}
      learn={[]}
      interests={[]}
      {...tags}
    />,
  )

const row = (name: string) => screen.getByRole("list", { name })

describe("MemberTags", () => {
  it("shows three tags of a row and the number of the rest", () => {
    renderTags({ teach: many("teach", 50) })

    expect(within(row("Teaches")).getByText("teach-3")).toBeInTheDocument()
    expect(screen.queryByText("teach-4")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "+47, show all: Teaches" })).toHaveTextContent("+47")
  })

  it("expands only the row that was asked for, and closes it again", async () => {
    renderTags({ teach: many("teach", 5), learn: many("learn", 5) })

    await userEvent.click(screen.getByRole("button", { name: "+2, show all: Teaches" }))

    expect(within(row("Teaches")).getByText("teach-5")).toBeInTheDocument()
    expect(screen.queryByText("learn-4")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Show less" }))
    expect(screen.queryByText("teach-4")).not.toBeInTheDocument()
  })

  it("has no button for three tags or fewer, and leaves empty categories out", () => {
    renderTags({ interests: many("hobby", 3) })

    expect(row("Interests")).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Teaches" })).not.toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Wants to learn" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("says so when a member has filled in no topics", () => {
    renderTags()

    expect(screen.getByText("No topics yet")).toBeInTheDocument()
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })
})
