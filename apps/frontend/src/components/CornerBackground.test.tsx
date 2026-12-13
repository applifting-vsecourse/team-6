import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { CornerBackground } from "@/components/CornerBackground"

const css = readFileSync(resolve(process.cwd(), "src/styles/global.css"), "utf8")
const darkTheme = /^\.dark \{([^}]*)\}/m.exec(css)![1]!
const darkToken = (name: string) => new RegExp(`--${name}: ([^;]+);`).exec(darkTheme)?.[1] ?? ""

const channels = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16))
const luminance = (rgb: number[]) => {
  const [r, g, b] = rgb.map((value) => {
    const part = value / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
const contrast = (a: number[], b: number[]) => {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

describe("CornerBackground", () => {
  it("is decorative: hidden from assistive tech, no text, no clicks", () => {
    const { container } = render(<CornerBackground />)
    const root = screen.getByTestId("corner-background")
    expect(root).toHaveAttribute("aria-hidden", "true")
    expect(root).toHaveClass("pointer-events-none")
    expect(container).toHaveTextContent("")
  })

  it("colours every shape with a token, never a hex", () => {
    const { container } = render(<CornerBackground />)
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}/i)
    expect(container.querySelectorAll("svg")).toHaveLength(5)
  })

  // Issue #243: grey text over the pale blobs was unreadable on the dark paper.
  it("keeps grey text readable over every shape in the dark theme", () => {
    const { container } = render(<CornerBackground />)
    expect(screen.getByTestId("corner-background")).toHaveClass("opacity-(--corner-strength)")
    const strength = Number(darkToken("corner-strength"))
    const paper = channels(darkToken("background"))
    const text = channels(darkToken("muted-foreground"))

    for (const shape of container.querySelectorAll("svg")) {
      const classes = shape.getAttribute("class")!
      const token = /text-(corner-\w+)/.exec(classes)![1]!
      const alpha = (strength * Number(/opacity-(\d+)/.exec(classes)![1])) / 100
      const blend = channels(darkToken(token)).map(
        (value, i) => value * alpha + paper[i]! * (1 - alpha),
      )
      expect(contrast(text, blend), token).toBeGreaterThanOrEqual(4.5)
    }
  })
})
