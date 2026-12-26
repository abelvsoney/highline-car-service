import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  Check,
  CreditCard,
  Printer,
  Users,
} from 'lucide-react'
import { useAccount } from '../account/Account'
import { Link } from 'react-router-dom'
import { CallHighline, Photo } from '../components/Shared'
import { fleet } from '../data/content'
import { modeName, type Leg, type Trip } from './model'
import type { Receipt } from './Payment'
import { fare } from './pricing'
import { FareLines, party, routeText, serviceName, when } from './Summary'

function Ride({ leg, stops = [], label }: { leg: Leg; stops?: string[]; label?: string }) {
  return (
    <section className="ride">
      <h3>
        <CalendarDays />
        {label && <strong>{label}</strong>}
        {when(leg.date, leg.time)}
      </h3>
      <ol>
        <li>
          <span>Pickup</span>
          {leg.pickup}
        </li>
        {stops.map((stop, i) => (
          <li key={i}>
            <span>Stop {i + 1}</span>
            {stop}
          </li>
        ))}
        {leg.destination && (
          <li>
            <span>Destination</span>
            {leg.destination}
          </li>
        )}
      </ol>
    </section>
  )
}

export function JourneyPlan({ trip }: { trip: Trip }) {
  const round = trip.mode === 'round-trip'
  const phone = trip.phone.trim()
  return (
    <div className="itinerary" id="itinerary" tabIndex={-1}>
      <h2>{serviceName(trip)}</h2>
      <p className="small">
        {trip.mode !== 'hourly' && modeName(trip) + ' · '}
        {routeText(trip)}
      </p>
      <Ride
        leg={trip}
        stops={trip.stops}
        label={round ? 'Outbound' : trip.legs.length ? 'Ride 1' : undefined}
      />
      {trip.legs.map((leg, i) => (
        <Ride key={i} leg={leg} label={'Ride ' + (i + 2)} />
      ))}
      {round && (
        <Ride
          label="Return"
          leg={{
            pickup: trip.destination,
            destination: trip.pickup,
            date: trip.returnDate,
            time: trip.returnTime,
          }}
          stops={trip.returnStops}
        />
      )}
      {(trip.flight || trip.ship || trip.itinerary) && (
        <dl className="ride-notes">
          {trip.flight && (
            <div>
              <dt>Flight</dt>
              <dd>{trip.flight}</dd>
            </div>
          )}
          {trip.ship && (
            <div>
              <dt>Ship</dt>
              <dd>{trip.ship}</dd>
            </div>
          )}
          {trip.itinerary && (
            <div>
              <dt>{trip.mode === 'hourly' ? 'Itinerary' : 'Requests'}</dt>
              <dd>{trip.itinerary}</dd>
            </div>
          )}
        </dl>
      )}
      <section className="guest">
        <h2>Passenger details</h2>
        <p>
          <Users />
          {party(trip)}
        </p>
        <address>
          <strong>
            {trip.first} {trip.last}
          </strong>
          {trip.company && <span>{trip.company}</span>}
          <span>{trip.email}</span>
          <span>{phone.startsWith('+') ? phone : trip.code + ' ' + phone}</span>
        </address>
        {trip.notes && (
          <p className="guest-notes">
            <strong>Special instructions</strong>
            {trip.notes}
          </p>
        )}
      </section>
    </div>
  )
}

export function Confirmation({ receipt, restart }: { receipt: Receipt; restart: () => void }) {
  const { account } = useAccount()
  const { trip, reference } = receipt
  const vehicle = fleet.find((v) => v.id === trip.vehicle)!
  const estimate = fare(trip)!
  function viewSummary() {
    const details = document.getElementById('itinerary')
    details?.focus({ preventScroll: true })
    details?.scrollIntoView()
  }
  return (
    <>
      <div className="success dark">
        <div className="success-copy">
          <p className="kicker">
            <Check className="seal" aria-hidden />
            Highline reservations
          </p>
          <h1 tabIndex={-1}>Your itinerary is ready.</h1>
          <p className="ref">
            Journey reference <strong>{reference}</strong>
          </p>
          <div className="actions">
            <button className="btn gold" onClick={() => window.print()}>
              <Printer />
              Print Summary
            </button>
            <button className="text-link" onClick={viewSummary}>
              View itinerary <ArrowDown />
            </button>
          </div>
        </div>
        <Photo id={vehicle.id} eager />
      </div>
      <div className="receipt">
        <JourneyPlan trip={trip} />
        <aside aria-label="Fare summary">
          <div className="receipt-fare">
            <h2>Fare summary</h2>
            <p>
              <strong>{vehicle.name}</strong>
              {vehicle.model}
            </p>
            <FareLines estimate={estimate} />
            <p className="method">
              <CreditCard />
              Visa ending in 4242
            </p>
          </div>
          <div className="assistance">
            <p>Questions about your ride?</p>
            <CallHighline />
          </div>
        </aside>
      </div>
      <div className="actions next-ride">
        <button className="btn" onClick={restart}>
          Book Another Ride <ArrowRight />
        </button>
        {account && (
          <Link to="/account/bookings" className="text-link">
            My bookings
          </Link>
        )}
        <Link to="/" className="text-link">
          Return to Homepage
        </Link>
      </div>
    </>
  )
}
