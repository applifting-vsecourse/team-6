import { useEffect, useState } from "react"

import { formatTimeWithSeconds } from "@/lib/date"

/** Ticks every second, so the staff can tell the screen from a screenshot. */
export function LiveClock() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return <time className="tabular-nums">{formatTimeWithSeconds(now)}</time>
}
