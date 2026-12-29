import { LocateFixed, MapPin } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { formatNumber } from "@/lib/date"

import "leaflet/dist/leaflet.css"

import { useLocationMap, type LocationMapOptions } from "@/features/profile/hooks/useLocationMap"

// Figma B2c: four presets. The slider below them reaches the longer ones.
const PRESET_RADII = [5, 10, 25, 50]

export function LocationMapPicker(props: LocationMapOptions) {
  const { t } = useTranslation()

  const {
    mapContainerRef,
    currentLat,
    currentLng,
    currentRadius,
    isLocating,
    locationNote,
    handleUseCurrentLocation,
    handleRadiusChange,
  } = useLocationMap(props)

  return (
    <div className="flex flex-col gap-3 md:gap-3.5">
      <Button
        type="button"
        variant="outline"
        onClick={handleUseCurrentLocation}
        disabled={isLocating}
        className="h-auto w-fit shrink-0 border-input bg-card px-3 py-2 text-small font-normal text-highlight"
      >
        <LocateFixed className="size-3.5" />
        {isLocating ? t("onboarding.place.locating") : t("onboarding.place.useCurrentLocation")}
      </Button>

      {locationNote && <p className="text-small text-muted-foreground">{locationNote}</p>}

      <div
        ref={mapContainerRef}
        data-testid="location-map-container"
        className="relative h-50 w-full overflow-hidden rounded-[10px] border border-border bg-secondary md:h-65"
        style={{ zIndex: 0 }}
      />

      {currentLat != null && currentLng != null && (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <span className="flex items-center gap-1 font-mono text-meta tracking-meta text-muted-foreground uppercase">
            <MapPin className="size-3 text-destructive" />
            {formatNumber(currentLat, {
              minimumFractionDigits: 4,
              maximumFractionDigits: 4,
            })}
            °,{" "}
            {formatNumber(currentLng, {
              minimumFractionDigits: 4,
              maximumFractionDigits: 4,
            })}
            °
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between">
          <Label
            htmlFor="radius-slider"
            className="text-compact font-medium text-foreground"
          >
            {t("onboarding.place.radiusSliderLabel")}
          </Label>
          {PRESET_RADII.includes(currentRadius) ? null : (
            <span className="font-mono text-meta tracking-meta text-highlight uppercase">
              {t("onboarding.place.radiusOption", { count: formatNumber(currentRadius) })}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_RADII.map((rad) => (
            <Button
              key={rad}
              type="button"
              variant={currentRadius === rad ? "default" : "outline"}
              aria-pressed={currentRadius === rad}
              size="sm"
              onClick={() => handleRadiusChange(rad)}
              className="h-auto rounded-full px-2.5 py-1 text-small font-normal"
            >
              {t("onboarding.place.radiusOption", { count: formatNumber(rad) })}
            </Button>
          ))}
        </div>

        <Slider
          id="radius-slider"
          min={5}
          max={200}
          step={5}
          value={[currentRadius]}
          onValueChange={([val]) => val !== undefined && handleRadiusChange(val)}
          aria-label={t("onboarding.place.radiusSliderLabel")}
        />
      </div>
    </div>
  )
}
