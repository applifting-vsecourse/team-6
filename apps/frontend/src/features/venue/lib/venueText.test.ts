import { describe, expect, it } from "vitest"

import { featurePoints, mapsUrl, placeLine, splitAddress, websiteUrl } from "./venueText"

describe("venueText", () => {
  it.each([
    ["Sokolovská 87, Praha 8 – Karlín", "Sokolovská 87", "Karlín"],
    ["Sokolovská 87, Praha 8 - Karlín", "Sokolovská 87", "Karlín"],
    ["Seifertova 12, Praha", "Seifertova 12", "Praha"],
    ["Letná", "Letná", ""],
  ])("splits %s", (address, street, area) => {
    expect(splitAddress(address)).toEqual({ street, area })
  })

  it("leaves out what is missing from the line under the name", () => {
    expect(placeLine({ address: "Letná", nearestStop: null })).toBe("Letná")
    expect(
      placeLine({
        address: "Sokolovská 87, Praha 8 – Karlín",
        nearestStop: "4 min from Křižíkova",
      }),
    ).toBe("Karlín · Sokolovská 87 · 4 min from Křižíkova")
  })

  it("reads the points and builds links", () => {
    expect(featurePoints(" Wi-Fi ·  · Big tables ")).toEqual(["Wi-Fi", "Big tables"])
    expect(websiteUrl("cafelajka.cz")).toBe("https://cafelajka.cz")
    expect(websiteUrl("http://cafelajka.cz")).toBe("http://cafelajka.cz")
    expect(mapsUrl({ name: "A & B", address: "Letná" })).toContain("query=A%20%26%20B%2C%20Letn")
  })
})
