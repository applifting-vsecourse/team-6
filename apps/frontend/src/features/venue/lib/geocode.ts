import { z } from "zod"

const resultSchema = z.array(z.object({ lat: z.coerce.number(), lon: z.coerce.number() }))

/**
 * Finds a venue's address on the map through OpenStreetMap's search. Only an admin's form asks, once
 * per finished address, which keeps within their limit of one request a second. Null: not found.
 */
export async function geocode(address: string) {
  const query = new URLSearchParams({ q: address, format: "jsonv2", limit: "1" })
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${query.toString()}`)
    if (!response.ok) return null
    const [first] = resultSchema.parse(await response.json())
    return first ? { latitude: roundPin(first.lat), longitude: roundPin(first.lon) } : null
  } catch {
    return null
  }
}

/** Four decimals are about ten metres. */
export const roundPin = (degrees: number) => Math.round(degrees * 10_000) / 10_000
