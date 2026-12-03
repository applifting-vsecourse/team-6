import type { MouseEvent } from "react"

/**
 * Makes a click anywhere on a card open its details view. The `[data-details-trigger]` button in
 * the card stays the keyboard way in.
 */
export function openDetailsOnClick(event: MouseEvent<HTMLElement>) {
  const card = event.currentTarget
  const target = event.target as Element
  // The dialog and its overlay are portalled out of the card, but React still bubbles their
  // clicks here; reacting to them would toggle the dialog again.
  if (!card.contains(target) || target.closest("button, a")) return
  card.querySelector<HTMLButtonElement>("[data-details-trigger]")?.click()
}
