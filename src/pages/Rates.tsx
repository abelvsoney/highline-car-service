import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, ArrowLeftRight } from 'lucide-react'
import { Field } from '../components/Fields'
import { usePage, FAQ, Photo } from '../components/Shared'
import { LocationInput } from '../booking/LocationInput'
import { useBooking } from '../booking/Booking'
import {
  capacityIssue,
  detectService,
  hourly,
  initialTrip,
  modeName,
  standard,
  type Trip,
} from '../booking/model'
import { extras, fare, money, rates, validHours } from '../booking/pricing'
import { locations, routeEstimate, samePlace } from '../data/locations'
import { fleet, questions } from '../data/content'

export function Rates() {
  usePage(
    'Rates & quotes',
    'Estimate your fare by route or hour and compare Highline vehicle classes.',
  )
  const { key } = useLocation()
  return (
    <>
      <section className="wrap section">
        <p className="kicker">Rates &amp; quotes</p>
        <h1>Estimate your fare</h1>
        <Quote key={key} />
      </section>
      <div className="panorama fare-road">
        <Photo id="drive" />
      </div>
      <section className="warm">
        <div className="wrap section tariff">
          <h2>Rates by vehicle</h2>
          <p>Each transfer includes the first 15 miles. Hourly rides are priced by duration.</p>
          <div>
            {fleet.map((v) => {
              const rate = rates[v.id]
              return (
                <article key={v.id}>
                  <h3>{v.name}</h3>
                  <dl>
                    {(
                      [
                        ['Base fare', rate.base],
                        ['Extra mile', rate.mile],
                        ['Per hour', rate.hour],
                      ] as const
                    ).map(([name, price]) => (
                      <div key={name}>
                        <dt>{name}</dt>
                        <dd>{money(price)}</dd>
                      </div>
                    ))}
                  </dl>
                  <Link className="text-link" to={'/fleet/' + v.id}>
                    View vehicle <ArrowRight />
                  </Link>
                </article>
              )
            })}
          </div>
          <p>
            Optional extras include meet &amp; greet ({money(extras.greet)}), child seats (
            {money(extras.seat)} each) and additional stops ({money(extras.stop)} each).
          </p>
          <Link to="/service-areas" className="text-link">
            Explore popular routes <ArrowRight />
          </Link>
        </div>
      </section>
      <FAQ items={[questions.fare, questions.hourly, questions.vehicle]} />
    </>
  )
}
function Quote() {
  const { state } = useLocation()
  const { trip, startTrip } = useBooking()
  const stop = locations.find((p) => p.id === state?.route)?.name
  const sea = locations.find((p) => p.id === 'sea')!.name
  const [draft, edit] = useState<Trip>(() => ({
    ...initialTrip,
    mode: state || trip.mode === 'multi-city' ? 'one-way' : trip.mode,
    pickup: stop ? (state.back ? stop : sea) : trip.pickup || 'SeaTac',
    destination: stop ? (state.back ? sea : stop) : trip.destination || 'Downtown Seattle',
    duration: trip.duration || '2',
    passengers: trip.passengers,
    bags: trip.bags,
  }))
  const byHour = draft.mode === 'hourly'
  function bind(name: 'pickup' | 'destination' | 'duration' | 'passengers' | 'bags') {
    return {
      value: draft[name],
      errors: {},
      name,
      set: (value: string) => edit({ ...draft, [name]: value }),
    }
  }
  const { miles, minutes, fallback } = routeEstimate(draft.pickup, draft.destination)
  const issue = !draft.pickup.trim()
    ? 'Enter a pickup location.'
    : byHour
      ? validHours(draft.duration)
        ? ''
        : 'Choose 0.25 to 24 hours in 15-minute increments.'
      : !draft.destination.trim() || samePlace(draft.pickup, draft.destination)
        ? 'Enter a different destination.'
        : ''
  const error =
    issue ||
    (!/^\d+$/.test(draft.passengers) || +draft.passengers < 1 || !/^\d+$/.test(draft.bags)
      ? 'Check your passenger and bag counts.'
      : '')
  const fits = fleet.some((v) => !capacityIssue(v, draft))
  const quote = {
    ...draft,
    service: byHour ? hourly : detectService({ ...draft, service: standard }),
  }
  return (
    <div className="quote split">
      <div>
        <div className="modes" role="group" aria-label="Quote type">
          {(['one-way', 'round-trip', 'hourly'] as const).map((mode) => (
            <button
              key={mode}
              aria-pressed={draft.mode === mode}
              onClick={() => edit({ ...draft, mode })}
            >
              {modeName({ mode })}
            </button>
          ))}
        </div>
        {(['pickup', 'destination'] as const).map((name) => {
          const field = bind(name)
          if (byHour && name === 'destination')
            return (
              <Field
                key={name}
                {...bind('duration')}
                type="number"
                min="0.25"
                max="24"
                step="0.25"
                label="Duration (hours)"
              />
            )
          return (
            <div key={name} className="quote-place">
              <LocationInput
                {...field}
                name={name}
                clearError={() => {}}
                commit={(v, selected) => {
                  if (selected) field.set(v)
                }}
              />
              {!byHour && name === 'pickup' && (
                <button
                  className="flip"
                  aria-label="Reverse quote route"
                  onClick={() =>
                    edit({ ...draft, pickup: draft.destination, destination: draft.pickup })
                  }
                >
                  <ArrowLeftRight />
                </button>
              )}
            </div>
          )
        })}
        <div className="pair">
          <Field {...bind('passengers')} type="number" min="1" label="Passengers" />
          <Field {...bind('bags')} type="number" min="0" label="Checked bags" />
        </div>
        <Link
          to="/reservation"
          className="text-link"
          onClick={() =>
            startTrip({ ...quote, mode: 'multi-city', service: byHour ? standard : quote.service })
          }
        >
          Plan a multi-city trip <ArrowRight />
        </Link>
      </div>
      <aside className="dark" aria-label="Vehicle fares">
        <p className="kicker">Your estimate</p>
        <div aria-live="polite">
          {error ? (
            <p role="alert">{error}</p>
          ) : (
            <>
              <h2>{modeName(draft)}</h2>
              <p>
                {byHour
                  ? draft.duration + ' hours'
                  : (fallback ? 'Unlisted route · Assumed distance · ' : '') +
                    miles +
                    ' mi · ' +
                    minutes +
                    ' min' +
                    (draft.mode === 'round-trip' ? ' each way' : '')}
              </p>
              {!fits && <p>For this party, plan a group trip.</p>}
              {fleet.map((v) => {
                if (capacityIssue(v, draft))
                  return (
                    <p className="too-small" key={v.id}>
                      {v.name} · Too small
                    </p>
                  )
                const total = fare(draft, v.id)!.total
                return (
                  <Link
                    key={v.id}
                    to="/reservation"
                    className="quote-row"
                    onClick={() => startTrip({ ...quote, vehicle: v.id })}
                  >
                    <span>{v.name}</span>
                    <strong key={total}>{money(total)}</strong>
                    <ArrowRight />
                  </Link>
                )
              })}
            </>
          )}
        </div>
        <p className="small">
          {fits && !error ? 'Select a fare to start a new trip. ' : ''}Fares in USD exclude extras
          and gratuity.
        </p>
        {trip.date && (
          <p className="small">
            <Link className="text-link" to="/reservation">
              Resume your current trip <ArrowRight />
            </Link>
          </p>
        )}
        <Link
          className="text-link"
          to="/contact"
          state={{ group: true }}
          onClick={() => startTrip(quote)}
        >
          Custom group inquiry <ArrowRight />
        </Link>
      </aside>
    </div>
  )
}
