import { happy } from "blobatar/expression"
import { Check } from "lucide-react"
import { useTranslation } from "react-i18next"

import { AnonymousBlobatar } from "@/components/AnonymousBlobatar"
import { Face } from "@/components/Face"
import { GazeBlobatar } from "@/components/GazeBlobatar"
import { cn } from "@/lib/utils"

import { Layer } from "./Layer"
import { FACE, type SEATS } from "./seats"

export function Seat({
  seat,
  learn,
  index,
  isOn,
}: {
  seat: (typeof SEATS)[number]
  learn: (typeof SEATS)[number]["teach"]
  index: number
  isOn: boolean
}) {
  const { t } = useTranslation()
  return (
    <div className={cn(`ci-seat ci-s${index}`, isOn && "ci-on")}>
      <span className="ci-free" />
      <div className="ci-faces">
        {index > 0 ? (
          <Layer kind="g">
            <AnonymousBlobatar
              seed={seat.seed}
              motion="always"
              className={FACE}
            />
          </Layer>
        ) : null}
        <Layer kind="c">
          <Face
            seed={seat.seed}
            motion="always"
            className={FACE}
          />
        </Layer>
        <Layer kind="h">
          <GazeBlobatar
            name={seat.seed}
            className={FACE}
            expression={happy}
          />
        </Layer>
      </div>
      <div className="ci-tags">
        <span className="ci-tag ci-teach">{t(`tags.${seat.teach}`)}</span>
        <span className="ci-tag ci-learn">
          <span>{t(`tags.${learn}`)}</span>
          {/* A copy of the neighbour's tag that flies in; theirs stays where it is. */}
          <span
            aria-hidden="true"
            className="ci-fly"
          >
            {t(`tags.${learn}`)}
          </span>
          <span className="ci-ok">
            <Check aria-hidden="true" />
          </span>
        </span>
      </div>
      <div className="ci-lab">
        <span className="ci-role">{t(`landing.animation.${seat.role}`)}</span>
        {"name" in seat ? (
          <span className="ci-name">{t(`landing.animation.${seat.name}`)}</span>
        ) : null}
      </div>
    </div>
  )
}
