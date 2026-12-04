export const kvintetKeys = {
  all: ["kvintet"] as const,
  formingPreview: () => [...kvintetKeys.all, "forming-preview"] as const,
  feed: () => [...kvintetKeys.all, "feed"] as const,
  left: () => [...kvintetKeys.all, "left"] as const,
  membership: () => [...kvintetKeys.all, "membership"] as const,
  mine: () => [...kvintetKeys.all, "mine"] as const,
  preview: (answers: object) => [...kvintetKeys.all, "preview", answers] as const,
  reference: () => [...kvintetKeys.all, "reference"] as const,
}
