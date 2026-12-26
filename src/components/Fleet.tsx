import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Users, BriefcaseBusiness } from 'lucide-react'
import { fleet, type Vehicle } from '../data/content'
import { useBooking } from '../booking/Booking'
import { capacityIssue } from '../booking/model'
import { money, rates } from '../booking/pricing'
import { Photo } from './Shared'

export function Capacity({ vehicle }: { vehicle: Vehicle }) {
  return (
    <span className="capacity">
      <span>
        <Users />
        {vehicle.seats} passengers
      </span>
      <span>
        <BriefcaseBusiness />
        {vehicle.bags} bags
      </span>
    </span>
  )
}

export function Fleet({ home = false }: { home?: boolean }) {
  const { trip, change } = useBooking()
  const [index, select] = useState(
    Math.max(
      0,
      fleet.findIndex((v) => v.id === trip.vehicle),
    ),
  )
  const vehicle = fleet[index]
  const Heading = home ? 'h3' : 'h2'
  const issue = capacityIssue(vehicle, trip)
  return (
    <section className={'wrap fleet ' + (home ? 'section' : '')}>
      <div className="fleet-head">
        {home && (
          <div>
            <p className="kicker">The fleet</p>
            <h2>Find your vehicle</h2>
          </div>
        )}
        <div className="tabs" role="tablist" aria-label="Vehicle class">
          {fleet.map((v, i) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={index === i}
              id={v.id}
              aria-controls="class-info"
              tabIndex={index === i ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={(event) => {
                const destination: Record<string, number> = {
                  ArrowLeft: (i + fleet.length - 1) % fleet.length,
                  ArrowRight: (i + 1) % fleet.length,
                  Home: 0,
                  End: fleet.length - 1,
                }
                const next = destination[event.key]
                if (next === undefined) return
                event.preventDefault()
                select(next)
                document.getElementById(fleet[next].id)?.focus()
              }}
            >
              <span className="full-name">{v.name}</span>
              <span className="short-name" aria-hidden>
                {v.name.split(' ').at(-1)}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div
        className="fleet-panel split"
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={vehicle.id}
        id="class-info"
      >
        <Photo key={vehicle.id} id={vehicle.id} eager={!home || index !== 0} />
        <div key={vehicle.id + '-details'}>
          <p className="kicker">
            0{index + 1} / 0{fleet.length}
          </p>
          <Heading>{vehicle.name}</Heading>
          <p>{vehicle.model}</p>
          <Capacity vehicle={vehicle} />
          <div className="fleet-description">
            {fleet.map((v) => (
              <p key={v.id} aria-hidden={v !== vehicle}>
                {v.use} {v.features}
              </p>
            ))}
          </div>
          <div className="from-price">
            From {money(rates[vehicle.id].base)}{' '}
            <span>· {money(rates[vehicle.id].hour)} / hour</span>
          </div>
          {issue ? (
            <>
              <p>{issue} Your trip needs more space.</p>
              <Link className="text-link" to="/reservation">
                Edit journey <ArrowRight />
              </Link>
            </>
          ) : (
            <Link to="/reservation" className="btn" onClick={() => change({ vehicle: vehicle.id })}>
              Select {vehicle.name} <ArrowRight />
            </Link>
          )}
          <Link className="text-link photo-link" to={'/fleet/' + vehicle.id}>
            View gallery & details <ArrowRight />
          </Link>
        </div>
      </div>
      <div className="fleet-tail">
        <p className="small">Fares are in USD. Luggage estimates use standard suitcases.</p>
        <Link className="text-link" to="/fleet/compare">
          Compare vehicles <ArrowRight />
        </Link>
      </div>
    </section>
  )
}
