import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useSwipeDownDismiss } from "@/lib/useSwipeDownDismiss"

function TestSheet({ onClose, isEnabled = true }: { onClose: () => void; isEnabled?: boolean }) {
  const { closeRef, handlers } = useSwipeDownDismiss(isEnabled)

  return (
    <div
      data-testid="sheet"
      data-state="open"
      {...handlers}
    >
      <button
        type="button"
        ref={closeRef}
        onClick={onClose}
        aria-label="Close"
      />
      <div data-testid="body">
        <div
          data-sheet-handle
          data-testid="handle"
        />
        <p>Text</p>
        <input aria-label="Name" />
        <button type="button">Save</button>
      </div>
    </div>
  )
}

const renderSheet = (isEnabled?: boolean) => {
  const onClose = vi.fn()
  render(
    <TestSheet
      onClose={onClose}
      isEnabled={isEnabled}
    />,
  )
  return { onClose, sheet: screen.getByTestId("sheet") }
}

const at = (clientY: number) => ({ clientX: 0, clientY })
const touching = (clientY: number) => ({ touches: [at(clientY)], changedTouches: [at(clientY)] })
const lifted = { touches: [], changedTouches: [] }

const swipe = (target: Element, distance: number) => {
  fireEvent.touchStart(target, touching(100))
  fireEvent.touchMove(target, touching(100 + distance))
  fireEvent.touchEnd(target, lifted)
}

const mouseDrag = (target: Element, distance: number) => {
  const mouse = { pointerType: "mouse", button: 0 }
  fireEvent.pointerDown(target, { ...mouse, clientY: 100 })
  fireEvent.pointerMove(target, { ...mouse, clientY: 100 + distance })
  fireEvent.pointerUp(target, { ...mouse, clientY: 100 + distance })
}

const scroll = (element: Element) => Object.defineProperty(element, "scrollTop", { value: 40 })

describe("useSwipeDownDismiss", () => {
  it("presses the close button after a drag past the threshold", () => {
    const { onClose } = renderSheet()

    swipe(screen.getByText("Text"), 101)

    expect(onClose).toHaveBeenCalledOnce()
  })

  it("follows the finger and snaps back after a shorter drag", () => {
    const { onClose, sheet } = renderSheet()

    fireEvent.touchStart(sheet, touching(100))
    fireEvent.touchMove(sheet, touching(200))
    expect(sheet.style.transform).toBe("translateY(100px)")
    fireEvent.touchEnd(sheet, lifted)

    expect(sheet.style.transform).toBe("")
    expect(onClose).not.toHaveBeenCalled()
  })

  it("puts back a sheet that refuses to close", async () => {
    const { sheet } = renderSheet()

    swipe(sheet, 150)

    await waitFor(() => expect(sheet.style.transform).toBe(""))
  })

  it("drops the drag when a second finger lands", () => {
    const { onClose, sheet } = renderSheet()

    fireEvent.touchStart(sheet, touching(100))
    fireEvent.touchMove(sheet, touching(250))
    fireEvent.touchStart(sheet, { touches: [at(250), at(260)], changedTouches: [at(260)] })
    fireEvent.touchEnd(sheet, lifted)

    expect(sheet.style.transform).toBe("")
    expect(onClose).not.toHaveBeenCalled()
  })

  it("leaves a field its touch, but lets a finger on a button swipe", () => {
    const { onClose } = renderSheet()

    swipe(screen.getByRole("textbox", { name: "Name" }), 150)
    expect(onClose).not.toHaveBeenCalled()

    swipe(screen.getByRole("button", { name: "Save" }), 150)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("drags with the mouse, except from a button, which would be clicked on release", () => {
    const { onClose } = renderSheet()

    mouseDrag(screen.getByRole("button", { name: "Save" }), 150)
    expect(onClose).not.toHaveBeenCalled()

    mouseDrag(screen.getByText("Text"), 150)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("scrolls scrolled content instead, unless the drag starts on the handle", () => {
    const { onClose } = renderSheet()
    scroll(screen.getByTestId("body"))

    swipe(screen.getByText("Text"), 150)
    expect(onClose).not.toHaveBeenCalled()

    swipe(screen.getByTestId("handle"), 150)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("does nothing where it is switched off", () => {
    const { onClose, sheet } = renderSheet(false)

    swipe(sheet, 150)

    expect(onClose).not.toHaveBeenCalled()
  })
})
