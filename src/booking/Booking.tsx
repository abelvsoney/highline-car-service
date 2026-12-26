import { createContext, useContext, useState, type ReactNode } from 'react'
import { initialTrip, updateTrip, type Trip } from './model'

type Booking = {
  trip: Trip
  change: (patch: Partial<Trip>) => void
  startTrip: (details: Partial<Trip>) => void
  reset: () => void
}
const Draft = createContext<Booking | null>(null)

export function BookingProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useState(initialTrip)
  const change = (patch: Partial<Trip>) => setTrip((previous) => updateTrip(previous, patch))
  // A new fare or map selection replaces the itinerary. Checkout edits keep the draft.
  const startTrip = (details: Partial<Trip>) => setTrip(updateTrip(initialTrip, details))
  const reset = () => setTrip(initialTrip)
  return <Draft.Provider value={{ trip, change, startTrip, reset }}>{children}</Draft.Provider>
}

export function useBooking() {
  const draft = useContext(Draft)
  if (!draft) throw new Error('Booking provider required')
  return draft
}
