import { describe, expect, it } from "vitest"

import { navItemsFor } from "@/components/Header/nav"

describe("navItemsFor", () => {
  it("leaves the Kvintet page out for someone who is not in a kvintet", () => {
    expect(navItemsFor(false).map((item) => item.to)).toEqual(["/overview", "/kvintet/feed"])
  })

  it("puts the Kvintet page between Home and the feed for a member", () => {
    expect(navItemsFor(true).map((item) => item.to)).toEqual([
      "/overview",
      "/kvintet",
      "/kvintet/feed",
    ])
  })
})
