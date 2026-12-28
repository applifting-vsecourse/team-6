import { describe, expect, it } from "vitest"

import { ownPath } from "./ownPath"

describe("ownPath", () => {
  it("keeps a page of this app", () => {
    expect(ownPath("/kvintet/feed?category=languages")).toBe("/kvintet/feed?category=languages")
    expect(ownPath(`${window.location.origin}/profile`)).toBe("/profile")
  })

  it.each([
    "https://evil.example/x",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    1,
  ])("never leaves the app: %s", (value) => {
    expect(ownPath(value)).toBe("/profile")
  })
})
