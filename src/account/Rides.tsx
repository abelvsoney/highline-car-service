import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarDays, CarFront, MapPin, Navigation, Users } from 'lucide-react'
import { useBooking } from '../booking/Booking'
import { JourneyPlan } from '../booking/Confirmation'
import { FareLines, party, when } from '../booking/Summary'
import { fare, money } from '../booking/pricing'
import { fleet } from '../data/content'
import { Photo } from '../components/Shared'
import { useAccount } from './Account'
import { repeatRide, rideStatus, type Ride } from './model'
import { Reschedule } from './Reschedule'

function ordered(rides: Ride[], filter: string) {
  return rides
    .filter((r) => rideStatus(r) === filter)
    .sort(
      ({ trip: a }, { trip: b }) =>
        (filter === 'Upcoming' ? 1 : -1) * (a.date + a.time).localeCompare(b.date + b.time),
    )
}

function RideCard({ ride, featured = false }: { ride: Ride; featured?: boolean }) {
  const { trip, reference } = ride
  const vehicle = fleet.find((v) => v.id === trip.vehicle)!
  return (
    <article className={'ride-card ' + (featured ? 'featured' : '')}>
      <Photo id={vehicle.id} eager={featured} />
      <div>
        <p className="kicker">{featured ? 'Your next ride' : reference}</p>
        <h2>{when(trip.date, trip.time)}</h2>
        <div className="ride-route">
          <span>
            <MapPin />
            {trip.pickup}
          </span>
          <span>
            <Navigation />
            {trip.destination || trip.duration + ' hours'}
          </span>
        </div>
        <div className="ride-meta">
          <span>
            <CarFront />
            {vehicle.name}
          </span>
          <span>
            <Users />
            {party(trip)}
          </span>
        </div>
        <div className="ride-bottom">
          <Link
            className={featured ? 'btn' : 'text-link'}
            to="/account/booking"
            state={{ reference }}
          >
            View details <ArrowRight />
          </Link>
          <strong>{money(fare(trip)!.total)}</strong>
        </div>
      </div>
    </article>
  )
}

function Empty({ filter }: { filter: string }) {
  return (
    <div className="empty-rides">
      <h2>No {filter.toLowerCase()} rides</h2>
      <Link className="btn" to="/reservation">
        Book a ride <ArrowRight />
      </Link>
    </div>
  )
}

export function Overview({ rides }: { rides: Ride[] }) {
  const next = ordered(rides, 'Upcoming')[0]
  return (
    <>
      {next ? <RideCard ride={next} featured /> : <Empty filter="Upcoming" />}
      <div className="actions shortcuts">
        <Link to="/account/bookings" className="text-link">
          <CalendarDays />
          View all bookings
        </Link>
        <Link to="/reservation" className="text-link">
          Book a new ride <ArrowRight />
        </Link>
      </div>
    </>
  )
}

export function Bookings({ rides }: { rides: Ride[] }) {
  const [filter, select] = useState('Upcoming')
  const shown = ordered(rides, filter)
  return (
    <>
      <div className="ride-filter" role="group" aria-label="Filter bookings">
        {['Upcoming', 'Completed', 'Cancelled'].map((option) => (
          <button key={option} aria-pressed={option === filter} onClick={() => select(option)}>
            {option}
          </button>
        ))}
      </div>
      <div key={filter} className="ride-list">
        {shown.length ? (
          shown.map((ride) => <RideCard key={ride.reference} ride={ride} />)
        ) : (
          <Empty filter={filter} />
        )}
      </div>
    </>
  )
}

export function RideDetails({ ride, rides }: { ride: Ride; rides: Ride[] }) {
  const { update } = useAccount()
  const { startTrip } = useBooking()
  const navigate = useNavigate()
  const [action, select] = useState('')
  const { trip, reference } = ride
  const status = rideStatus(ride)
  function save(next: Ride) {
    update({ rides: rides.map((r) => (r.reference === reference ? next : r)) })
    select(next.cancelled ? '' : 'updated')
  }
  return (
    <>
      <div className="manage-ride">
        <strong role="status">
          {reference} · {status}
          {action === 'updated' ? ' · Schedule updated' : ''}
        </strong>
        <div className="actions">
          {status === 'Upcoming' && (
            <>
              <button className="text-link" onClick={() => select('schedule')}>
                <CalendarDays />
                Reschedule
              </button>
              <button className="text-link danger" onClick={() => select('cancel')}>
                Cancel ride
              </button>
            </>
          )}
          <button
            className="btn"
            onClick={() => {
              startTrip(repeatRide(trip))
              navigate('/reservation')
            }}
          >
            Book again <ArrowRight />
          </button>
        </div>
      </div>
      {action === 'schedule' && (
        <Reschedule
          trip={trip}
          save={(changed) => save({ ...ride, trip: changed })}
          close={() => select('')}
        />
      )}
      {action === 'cancel' && (
        <div className="cancel-ride warm" role="group" aria-label="Confirm cancellation">
          <h2>Cancel this ride?</h2>
          <p>This will cancel the entire itinerary for {when(trip.date, trip.time)}.</p>
          <div className="actions">
            <button className="btn" onClick={() => select('')}>
              Keep ride
            </button>
            <button className="text-link danger" onClick={() => save({ ...ride, cancelled: true })}>
              Confirm cancellation
            </button>
          </div>
        </div>
      )}
      <div className="receipt booking">
        <JourneyPlan trip={trip} />
        <aside className="receipt-fare">
          <h2>{ride.cancelled ? 'Original fare' : 'Fare summary'}</h2>
          <p>{fleet.find((v) => v.id === trip.vehicle)?.name}</p>
          <FareLines estimate={fare(trip)!} />
        </aside>
      </div>
    </>
  )
}
