import { useEffect, useRef } from "react"
import L from "leaflet"

import "leaflet/dist/leaflet.css"

import { roundPin } from "@/features/venue/lib/geocode"

type VenuePinMapProps = {
  latitude: number | null
  longitude: number | null
  label: string
  onMove: (latitude: number, longitude: number) => void
}

// The Czech Republic, until there is an address.
const START: L.LatLngTuple = [49.8, 15.5]

const pinIcon = () =>
  L.divIcon({
    className: "kvinted-map-pin",
    html: `<div style="width: 16px; height: 16px; margin: 6px; border-radius: 50%; background: var(--highlight); border: 2.5px solid var(--card); box-shadow: 0 1px 4px rgba(0,0,0,0.35);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  })

/** Where the venue is: follows the address, and the pin can be dragged or put by a click. */
export function VenuePinMap({ latitude, longitude, label, onMove }: VenuePinMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onMoveRef = useRef(onMove)

  useEffect(() => {
    onMoveRef.current = onMove
  }, [onMove])

  useEffect(() => {
    if (!containerRef.current) return
    try {
      const map = L.map(containerRef.current, { center: START, zoom: 6, scrollWheelZoom: false })
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(map)
      map.on("click", ({ latlng }: L.LeafletMouseEvent) =>
        onMoveRef.current(roundPin(latlng.lat), roundPin(latlng.lng)),
      )
      mapRef.current = map
    } catch {
      // jsdom cannot lay a map out; the form works without it.
    }
    return () => {
      mapRef.current?.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || latitude === null || longitude === null) return
    const position: L.LatLngTuple = [latitude, longitude]
    if (markerRef.current) {
      markerRef.current.setLatLng(position)
    } else {
      const marker = L.marker(position, { draggable: true, icon: pinIcon(), alt: label }).addTo(map)
      marker.on("dragend", () => {
        const { lat, lng } = marker.getLatLng()
        onMoveRef.current(roundPin(lat), roundPin(lng))
      })
      markerRef.current = marker
      map.setView(position, 15)
      return
    }
    // A new address can be anywhere; a pin moved by hand is already in view.
    if (!map.getBounds().contains(position)) map.setView(position, 15)
  }, [latitude, longitude, label])

  return (
    <div
      ref={containerRef}
      role="group"
      aria-label={label}
      // z-0 keeps Leaflet's own layers under the popovers and dialogs.
      className="relative z-0 h-55 w-full overflow-hidden rounded-[10px] border border-border bg-secondary"
    />
  )
}
