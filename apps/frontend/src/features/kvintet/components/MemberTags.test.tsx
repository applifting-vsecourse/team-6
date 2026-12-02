import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { makeMember } from "@/test/fixtures"

import { MemberTags } from "@/features/kvintet/components/MemberTags"

vi.mock("@/features/kvintet/lib/useSlugLabel", () => ({
  useSlugLabel: () => (_kind: string, slug: string) => slug,
}))

const many = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => `${prefix}-${index + 1}`)

const row = (name: string) => screen.getByRole("list", { name })

describe("MemberTags", () => {
  it("shows three tags of a row and the number of the rest", () => {
    render(<MemberTags member={makeMember({ teachTags: many("teach", 50) })} />)

    expect(within(row("Teaches")).getByText("teach-3")).toBeInTheDocument()
    expect(screen.queryByText("teach-4")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "+47, show all: Teaches" })).toHaveTextContent("+47")
  })

  it("expands only the row that was asked for, and closes it again", async () => {
    render(
      <MemberTags
        member={makeMember({ teachTags: many("teach", 5), learnTags: many("learn", 5) })}
      />,
    )

    await userEvent.click(screen.getByRole("button", { name: "+2, show all: Teaches" }))

    expect(within(row("Teaches")).getByText("teach-5")).toBeInTheDocument()
    expect(screen.queryByText("learn-4")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Show less" }))
    expect(screen.queryByText("teach-4")).not.toBeInTheDocument()
  })

  it("has no button for three tags or fewer, and leaves empty categories out", () => {
    render(<MemberTags member={makeMember({ interestTags: many("hobby", 3) })} />)

    expect(row("Interests")).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Teaches" })).not.toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Wants to learn" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("says so when a member has filled in no topics", () => {
    render(<MemberTags member={makeMember()} />)

    expect(screen.getByText("No topics yet")).toBeInTheDocument()
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })
})
