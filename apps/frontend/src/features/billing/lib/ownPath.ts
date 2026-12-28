/** A path of this app from a URL parameter; anything pointing elsewhere becomes the profile. */
export function ownPath(value: unknown): string {
  if (typeof value !== "string") return "/profile"
  const url = URL.parse(value, window.location.origin)
  return url?.origin === window.location.origin ? url.pathname + url.search : "/profile"
}
