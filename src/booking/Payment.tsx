import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { fare, money } from './pricing'
import type { Trip } from './model'

export type Receipt = { trip: Trip; reference: string }
type PaymentProps = { trip: Trip; validate: () => boolean; complete: (receipt: Receipt) => void }
export function Payment({ trip, validate, complete }: PaymentProps) {
  const timer = useRef<number | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const estimate = fare(trip)
  function pay() {
    if (timer.current !== undefined || !validate() || !fare(trip)) return
    setBusy(true)
    timer.current = window.setTimeout(() => {
      const suffix = crypto
        .getRandomValues(new Uint32Array(1))[0]
        .toString(16)
        .padStart(8, '0')
        .slice(0, 6)
        .toUpperCase()
      complete({ trip, reference: 'HL-' + suffix })
    }, 1250)
  }
  return (
    <div className="payment">
      <h2>Payment method</h2>
      <div className="card dark">
        <div>
          <img src={import.meta.env.BASE_URL + 'emblem-192.webp'} alt="Highline" />
          <strong>Visa</strong>
        </div>
        <span aria-label="Card ending in 4242">•••• &nbsp;•••• &nbsp;•••• &nbsp;4242</span>
        <div>
          <span>
            <small>Cardholder</small>
            {trip.first} {trip.last}
          </span>
          <span>
            <small>Expires</small>12/30
          </span>
          <span>
            <small>Code</small>•••
          </span>
        </div>
      </div>
      <div role="status">
        <button className="btn" onClick={pay} disabled={busy || !estimate}>
          {busy ? (
            <>
              <LoaderCircle className="spin" />
              Preparing itinerary…
            </>
          ) : (
            'Complete itinerary — ' + money(estimate?.total ?? 0)
          )}
        </button>
      </div>
    </div>
  )
}
