import { useLayoutEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, Pencil, Users } from 'lucide-react'
import { fleet, services } from '../data/content'
import { routeEstimate, samePlace } from '../data/locations'
import { displayDay, displayTime } from './dates'
import { Photo } from '../components/Shared'
import { Capacity } from '../components/Fleet'
import { luggageText, modeName, capacityIssue, type Trip } from './model'
import { additions, fare, money, tipCents } from './pricing'

export function when(date: string, time: string) {
  const day = date && displayDay(date)
  return [day, time && displayTime(time) + ' PT'].filter(Boolean).join(' · ')
}
export function party(trip: Trip) {
  return (
    (trip.passengers || 0) +
    (+trip.passengers === 1 ? ' passenger' : ' passengers') +
    ' · ' +
    luggageText(trip)
  )
}
export function routeText(trip: Trip) {
  if (trip.mode === 'hourly') return trip.duration ? trip.duration + ' hr' : ''
  if (!trip.pickup.trim() || !trip.destination.trim() || samePlace(trip.pickup, trip.destination))
    return ''
  if (trip.mode === 'multi-city') {
    const fallback = [trip, ...trip.legs].some(
      (l) => l.pickup && l.destination && routeEstimate(l.pickup, l.destination).fallback,
    )
    return (
      trip.legs.length +
      1 +
      ' rides · each priced separately' +
      (fallback ? ' · 15 mi assumed for unlisted routes' : '')
    )
  }
  const { miles, minutes, fallback } = routeEstimate(trip.pickup, trip.destination)
  return (
    (fallback ? 'Unlisted route · Assumed distance' : 'Estimated trip') +
    ' · ' +
    miles +
    ' mi · ' +
    minutes +
    ' min' +
    (trip.mode === 'round-trip' ? ' each way' : '')
  )
}
export function serviceName(trip: Trip) {
  return services.find((s) => s.slug === trip.service)?.title ?? 'Private transfer'
}

function service(trip: Trip) {
  const title = serviceName(trip)
  return title + (trip.mode === 'hourly' ? '' : ' · ' + modeName(trip))
}

export function FareLines({
  estimate,
  showTotal = true,
}: {
  estimate: NonNullable<ReturnType<typeof fare>>
  showTotal?: boolean
}) {
  return (
    <dl>
      {estimate.lines.map(({ label, cents }, i) => (
        <div key={i}>
          <dt>{label}</dt>
          <dd key={cents}>{money(cents)}</dd>
        </div>
      ))}
      {showTotal && (
        <div className="total-line">
          <dt>Total (USD)</dt>
          <dd>{money(estimate.total)}</dd>
        </div>
      )}
    </dl>
  )
}

export function Summary({ trip }: { trip: Trip }) {
  const [open, toggle] = useState(false)
  const vehicle = fleet.find((v) => v.id === trip.vehicle)
  const scene = vehicle?.id ?? services.find((s) => s.slug === trip.service)?.photo ?? 'cabin'
  const fit = vehicle ?? fleet.find((v) => !capacityIssue(v, trip))
  const estimate = fit && fare(trip, fit.id)
  const startingPrice = !vehicle && !!estimate
  const heading = startingPrice ? 'Fares from' : 'Estimated total'
  const total = estimate && money(estimate.total)
  const distance = routeText(trip)
  const panel = useRef<HTMLElement>(null)

  // On a short screen the whole panel travels with the page until the total is in view.
  useLayoutEffect(() => {
    const element = panel.current!
    const observer = new ResizeObserver(([entry]) => {
      element.style.setProperty('--panel-height', entry.borderBoxSize[0].blockSize + 'px')
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <aside
      ref={panel}
      aria-label="Journey and fare"
      className={'estimate' + (!estimate ? ' unpriced' : '')}
    >
      <div className="bill dark">
        {total && (
          <div>
            <span>{heading}</span>
            <strong aria-live="polite" aria-atomic="true">
              <span className="visually-hidden">{heading} </span>
              <span key={total}>{total}</span>
            </strong>
          </div>
        )}
        <button
          className="reveal"
          type="button"
          aria-expanded={open}
          aria-controls="journey-summary"
          onClick={() => toggle(!open)}
        >
          <span>{open ? 'Hide' : 'Show'} journey summary</span>
          <ChevronDown />
        </button>
      </div>
      <div id="journey-summary" className={'breakdown' + (open ? ' open' : '')}>
        <div className="summary-scene" data-scene={scene}>
          <Photo key={scene} id={scene} sizes="(max-width: 900px) 90vw, 420px" decorative />
        </div>
        <div className="summary-heading">
          <div>
            <h2>Your journey</h2>
            <p>{service(trip)}</p>
          </div>
          <img src={import.meta.env.BASE_URL + 'emblem-192.webp'} alt="" width="54" />
        </div>
        <div className="route">
          <div>
            <span className="visually-hidden">Pickup</span>
            {trip.pickup || 'Pickup location'}
          </div>
          {trip.mode !== 'hourly' && (
            <div>
              <span className="visually-hidden">Destination</span>
              {trip.destination || 'Destination'}
            </div>
          )}
        </div>
        {distance && <p className="small">{distance}</p>}
        <div className="facts">
          <div>
            <CalendarDays />
            <span>
              {when(trip.date, trip.time) || 'Pickup date and time'}
              {trip.mode === 'round-trip' && (
                <span>Return · {when(trip.returnDate, trip.returnTime) || 'To be set'}</span>
              )}
            </span>
          </div>
          {trip.legs.map((l, i) => (
            <div key={i}>
              <CalendarDays />
              <span>
                Ride {i + 2} · {when(l.date, l.time) || 'Pickup date and time'}
                <span>
                  {l.pickup || 'Pickup'} → {l.destination || 'Destination'}
                </span>
              </span>
            </div>
          ))}
          <div>
            <Users />
            <span>
              {party(trip)}
              {(trip.first || trip.last) && (
                <span>
                  {trip.first} {trip.last}
                </span>
              )}
            </span>
          </div>
        </div>
        {vehicle && (
          <div key={vehicle.id} className="summary-vehicle">
            <div>
              <strong>{vehicle.name}</strong>
              <p>{vehicle.model}</p>
            </div>
          </div>
        )}
        {estimate && vehicle ? (
          <FareLines estimate={estimate} showTotal={false} />
        ) : (
          <p className="small summary-hint">
            {vehicle
              ? 'Complete your journey details for an estimate.'
              : fit
                ? 'Select a vehicle to see your fare breakdown.'
                : 'No single vehicle fits this party.'}
          </p>
        )}
      </div>
    </aside>
  )
}

type DetailsProps = { trip: Trip; edit?: (index: number) => void }
export function TripDetails({ trip, edit }: DetailsProps) {
  const vehicle = fleet.find((v) => v.id === trip.vehicle)
  const round = trip.mode === 'round-trip'
  const byHour = trip.mode === 'hourly'
  const items = additions(trip)
  const number = trip.phone.trim()
  const sections: { title: string; rows: [string, string][] }[] = [
    {
      title: 'Journey',
      rows: [
        ['Service', service(trip)],
        ['Pickup', trip.pickup],
        ['When', when(trip.date, trip.time)],
        ['Stops', trip.stops.join(' → ')],
        ['Destination', trip.destination],
        ...trip.legs.map((l, i): [string, string] => [
          'Ride ' + (i + 2),
          l.pickup + ' → ' + l.destination + ' · ' + when(l.date, l.time),
        ]),
        [byHour ? 'Duration' : 'Estimate', routeText(trip)],
        ['Flight', trip.flight],
        ['Ship', trip.ship],
        ['Return', round ? trip.destination + ' → ' + trip.pickup : ''],
        ['Return pickup', when(trip.returnDate, trip.returnTime)],
        ['Return stops', trip.returnStops.join(' → ')],
        [byHour ? 'Itinerary' : 'Requests', trip.itinerary],
      ],
    },
    { title: 'Vehicle', rows: [] },
    {
      title: 'Additional services',
      rows: [
        ...items.map(({ label, cents }): [string, string] => [label, money(cents)]),
        [
          'Gratuity',
          trip.gratuity === 'none'
            ? 'None'
            : trip.gratuity === 'custom'
              ? money(tipCents(trip.customTip) ?? 0)
              : trip.gratuity + '%',
        ],
      ],
    },
    {
      title: 'Passenger',
      rows: [
        ['Name', trip.first + ' ' + trip.last],
        ['Company', trip.company],
        ['Email', trip.email],
        ['Phone', number.startsWith('+') ? number : trip.code + ' ' + number],
        ['Party', party(trip)],
        ['Instructions', trip.notes],
      ],
    },
  ]
  return (
    <div className="itinerary" id="itinerary" tabIndex={-1}>
      {sections.map(({ title, rows }, i) => (
        <section key={title}>
          <div className="section-heading">
            <h2>{title}</h2>
            {edit && (
              <button
                type="button"
                aria-label={'Edit ' + title.toLowerCase()}
                className="text-link"
                onClick={() => edit(i)}
              >
                <Pencil />
                Edit
              </button>
            )}
          </div>
          {i === 1 && vehicle ? (
            <div className="chosen">
              <Photo id={vehicle.id} small eager />
              <div>
                <strong>{vehicle.name}</strong>
                <p>{vehicle.model}</p>
                <Capacity vehicle={vehicle} />
              </div>
            </div>
          ) : (
            <dl>
              {rows.map(
                ([label, value]) =>
                  value.trim() && (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ),
              )}
            </dl>
          )}
        </section>
      ))}
    </div>
  )
}
