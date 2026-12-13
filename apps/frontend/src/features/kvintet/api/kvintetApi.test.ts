import { HTTPError } from "ky"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ZodError } from "zod"

import { api } from "@/lib/api-client"

import { leaveKvintet, myKvintetQueryOptions } from "./kvintetApi"

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), delete: vi.fn() } }))

const apiError = (status: number, code: string) =>
  Object.assign(
    new HTTPError(new Response(null, { status }), new Request("http://api.test"), {} as never),
    { data: { code } },
  )

const fetchMine = () => myKvintetQueryOptions().queryFn?.({} as never)

describe("myKvintetQueryOptions", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset()
  })

  // Issue #243: the server says "no kvintet" without an error status, so the console stays clean.
  it("reads 204 as no kvintet", async () => {
    vi.mocked(api.get).mockResolvedValue({ status: 204 } as never)

    await expect(fetchMine()).resolves.toBeNull()
  })

  it.each([
    [403, "forbidden"],
    [404, "not_found"],
  ])("lets a %i %s error surface instead of showing the empty state", async (status, code) => {
    vi.mocked(api.get).mockRejectedValue(apiError(status, code))

    await expect(fetchMine()).rejects.toBeInstanceOf(HTTPError)
  })
})

describe("leaveKvintet", () => {
  const answer = (json: unknown) =>
    vi.mocked(api.delete).mockReturnValue({ json: () => Promise.resolve(json) } as never)

  it("leaves and checks the shape of the answer", async () => {
    answer({ success: true })
    await expect(leaveKvintet()).resolves.toEqual({ success: true })
    expect(api.delete).toHaveBeenCalledWith("kvintets/mine/membership")

    answer({})
    await expect(leaveKvintet()).rejects.toBeInstanceOf(ZodError)
  })
})
