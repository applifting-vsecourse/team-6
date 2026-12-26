import { useRef, useState } from "react"
import type { UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { geocode } from "@/features/venue/lib/geocode"
import type { VenueFormValues } from "@/features/venue/lib/venueForm"

export type PinState = "idle" | "searching" | "found" | "notFound"

/** Keeps the pin with the address: typing an address moves the pin, and the pin can be put by hand. */
export function useAddressPin(form: UseFormReturn<VenueFormValues>) {
  const { t } = useTranslation()
  const [state, setState] = useState<PinState>("idle")
  const lookedUp = useRef(form.getValues("address").trim())
  const pending = useRef<Promise<void>>(Promise.resolve())

  const place = (latitude: number, longitude: number) => {
    form.setValue("latitude", latitude, { shouldDirty: true })
    form.setValue("longitude", longitude, { shouldDirty: true })
    form.clearErrors("address")
  }

  const search = async (address: string) => {
    setState("searching")
    const pin = await geocode(address)
    // A newer address is being looked up, or the admin has put the pin themself meanwhile.
    if (lookedUp.current !== address) return
    if (pin) {
      place(pin.latitude, pin.longitude)
      setState("found")
      return
    }
    setState("notFound")
    if (form.getValues("latitude") === null) {
      form.setError("address", { message: t("venue.form.errors.addressNotFound") })
    }
  }

  const lookUp = () => {
    const address = form.getValues("address").trim()
    if (!address || address === lookedUp.current) return
    lookedUp.current = address
    pending.current = search(address)
  }

  const movePin = (latitude: number, longitude: number) => {
    lookedUp.current = form.getValues("address").trim()
    place(latitude, longitude)
    setState("idle")
  }

  return {
    state,
    lookUp,
    movePin,
    /** Resolves when no address is being looked up, so a quick Save still gets its pin. */
    settled: () => pending.current,
  }
}

export type AddressPin = ReturnType<typeof useAddressPin>
