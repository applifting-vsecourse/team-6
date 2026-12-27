import { unsure } from "blobatar/expression"
import { useTranslation } from "react-i18next"

import { Face } from "@/components/Face"
import { GazeBlobatar } from "@/components/GazeBlobatar"

import { Seat } from "./Seat"
import { FACE, SEATS } from "./seats"

/** The five seats, you alone before they gather, and the count in the middle. */
export function SeatRing({ flags, count }: { flags: ReadonlySet<string>; count: number }) {
  const { t } = useTranslation()

  return (
    <>
      {SEATS.map((seat, i) => (
        <Seat
          key={i}
          seat={seat}
          learn={SEATS[(i + 1) % SEATS.length]!.teach}
          index={i}
          isOn={flags.has(`on${i}`)}
        />
      ))}
      <div className="ci-solo">
        <span className="ci-u">
          <GazeBlobatar
            name="jana"
            className={FACE}
            expression={unsure}
          />
        </span>
        <span className="ci-c">
          <Face
            seed="jana"
            motion="always"
            className={FACE}
          />
        </span>
      </div>
      <div className="ci-thought">{t("landing.animation.thought")}</div>
      <div className="ci-center">
        <span className="ci-count">{t("landing.animation.count", { n: count })}</span>
      </div>
    </>
  )
}
