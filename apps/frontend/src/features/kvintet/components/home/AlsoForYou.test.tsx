import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { makeFeedKvintet } from "@/test/fixtures"

import { AlsoForYou } from "@/features/kvintet/components/home/AlsoForYou"

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 190,
    height: 120,
  } as DOMRect)
})

const renderCards = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AlsoForYou
        items={[
          makeFeedKvintet({ id: "f2", title: "From Excel to Python" }),
          makeFeedKvintet({ id: "f3", title: "Public speaking" }),
        ]}
        joiningId={null}
        onJoin={vi.fn()}
      />
    </QueryClientProvider>,
  )

describe("AlsoForYou", () => {
  it("puts the two cards side by side only where each has room for its title and button", () => {
    renderCards()

    // Between 768 and 1280 px a column is about 310 px wide, too narrow for cover, title and button.
    const list = screen.getByRole("list")
    expect(list).toHaveClass("xl:grid-cols-2")
    expect(list).not.toHaveClass("md:grid-cols-2")
  })

  it("says so when the members share no time", () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AlsoForYou
          items={[
            makeFeedKvintet({
              commonAvailability: {
                mornings: false,
                afternoons: false,
                evenings: false,
                weekdays: false,
                weekends: false,
              },
              meetingFrequency: null,
            }),
          ]}
          joiningId={null}
          onJoin={vi.fn()}
        />
      </QueryClientProvider>,
    )

    expect(screen.getByText("No shared time yet")).toBeInTheDocument()
  })

  it("gives each card a title and a Details button", () => {
    renderCards()

    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2)
    expect(screen.getAllByRole("button", { name: /^View / })).toHaveLength(2)
  })
})
