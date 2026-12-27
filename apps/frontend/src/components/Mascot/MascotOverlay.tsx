import { useMemo, useState } from "react"
import { happy, sleepy } from "blobatar/expression"
import { AnimatePresence, motion } from "motion/react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"

import { LOOK_AWAY_TRAVEL, lookAwayFromPointer } from "./lookAway"
import { MascotBubble } from "./MascotBubble"
import { MASCOT_SEED, useMascotContext } from "./MascotContext"
import { MascotFace } from "./MascotFace"
import { useMascotFlight } from "./useMascotFlight"

const CROSS_FADE = { duration: 0.35 } as const

/**
 * The one mascot of the app. It lives above the router, so it can fly from one page to another:
 * pages only declare an anchor, and it springs to the on-screen rectangle of that anchor.
 */
export function MascotOverlay() {
  const { t } = useTranslation()
  const context = useMascotContext()
  // The text of the bubble that was closed with its cross; the same text stays closed.
  const [closedText, setClosedText] = useState<string | null>(null)
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(undefined)
  const { x, y, width, height, layout, isArrived, isBehindHeader, resetFlight } =
    useMascotFlight(measuredWidth)
  const stage = context?.stage ?? null

  const seed = stage?.seed
  const bubble = stage?.bubble
  const isEyesClosed = stage?.isEyesClosed === true
  // While the eyes are shut they also look the other way from the cursor, away from the password.
  // `layout` changes when the mascot moves, so the point is worked out again then.
  const lookAway = useMemo(
    () =>
      isEyesClosed ? lookAwayFromPointer(x.get(), y.get(), width.get(), height.get()) : "pointer",
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isEyesClosed, layout, x, y, width, height],
  )
  const travel = isEyesClosed ? LOOK_AWAY_TRAVEL : undefined
  const isClosed = bubble?.text === closedText

  return (
    <>
      <AnimatePresence onExitComplete={resetFlight}>
        {stage ? (
          <motion.div
            key="mascot"
            className="pointer-events-none fixed top-0 left-0 z-45"
            style={{ x, y, width, height }}
            initial={{ opacity: 0 }}
            animate={{ opacity: isBehindHeader ? 0 : 1 }}
            // Gone at once, like the rest of the page it was on.
            exit={{ opacity: 0, transition: { duration: 0 } }}
            transition={{ duration: 0.2 }}
          >
            {/* Decorative: the bubble carries the words, so the face adds nothing for a screen reader. */}
            <div
              aria-hidden
              className="absolute inset-0"
            >
              <motion.div
                className="absolute inset-0"
                initial={false}
                animate={{ opacity: seed ? 0 : 1, scale: seed ? 0.85 : 1 }}
                transition={CROSS_FADE}
              >
                <MascotFace
                  name={MASCOT_SEED}
                  expression={isEyesClosed ? sleepy : (stage.expression ?? happy)}
                  shakeKey={stage.shakeKey}
                  lookAt={lookAway}
                  travel={travel}
                />
              </motion.div>
              <AnimatePresence>
                {seed ? (
                  <motion.div
                    key={seed}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: [0.85, 1.08, 1] }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={CROSS_FADE}
                  >
                    <MascotFace
                      name={seed}
                      expression={isEyesClosed ? sleepy : stage.expression}
                      shakeKey={stage.shakeKey}
                      lookAt={lookAway}
                      travel={travel}
                    />
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            {/* Once its bubble is closed the mascot is the way to bring it back. */}
            {isClosed ? (
              <Button
                variant="ghost"
                aria-label={t("tour.showHint")}
                onClick={() => setClosedText(null)}
                className="pointer-events-auto absolute inset-0 size-full rounded-full p-0 hover:bg-transparent"
              />
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
      {/* Not inside the mascot: that one moves with a transform, which would carry it along. */}
      <AnimatePresence>
        {bubble && layout && !isClosed ? (
          <MascotBubble
            key="bubble"
            bubble={bubble}
            layout={layout}
            isVisible={isArrived}
            onClose={
              bubble.onClose ?? (bubble.isClosable ? () => setClosedText(bubble.text) : undefined)
            }
            onMeasure={setMeasuredWidth}
          />
        ) : null}
      </AnimatePresence>
    </>
  )
}
