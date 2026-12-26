import { addDays } from '../booking/dates'
import { initialTrip, updateTrip, type Trip } from '../booking/model'
import { today, wallTime } from '../booking/validation'
import { airport } from '../data/content'
import type { Receipt } from '../booking/Payment'

export type Profile = Pick<Trip, 'first' | 'last' | 'email' | 'phone' | 'code' | 'notes'>
export type Place = { label: string; address: string }
export type Ride = Receipt & { cancelled?: boolean }
export type Account = { profile: Profile; places: Place[]; rides: Ride[] }

export const sampleProfile: Profile = {
  first: 'Alex',
  last: 'Morgan',
  email: 'alex@example.com',
  phone: '206-555-0142',
  code: '+1',
  notes: '',
}

export function sampleAccount(): Account {
  const day = today()
  const trip = updateTrip(initialTrip, {
    ...sampleProfile,
    service: airport,
    pickup: 'SeaTac',
    destination: 'Downtown Seattle',
    date: addDays(day, 5),
    time: '09:30',
    vehicle: 'suv',
    passengers: '2',
    bags: '1',
    greet: true,
    gratuity: '15',
  })
  return {
    profile: sampleProfile,
    places: [
      { label: 'Home', address: 'Bellevue' },
      { label: 'Work', address: 'Downtown Seattle' },
      { label: 'Airport', address: trip.pickup },
    ],
    rides: [
      { reference: 'HL-84F21A', trip },
      {
        reference: 'HL-7234AE',
        trip: updateTrip(trip, {
          date: addDays(day, -12),
          pickup: 'Bellevue',
          destination: 'SeaTac',
          time: '16:15',
          vehicle: 'sedan',
          greet: false,
        }),
      },
      {
        reference: 'HL-917C30',
        cancelled: true,
        trip: updateTrip(trip, { date: addDays(day, 15), destination: 'Redmond', time: '11:00' }),
      },
    ],
  }
}

export function rideStatus(ride: Ride, now = Date.now()) {
  if (ride.cancelled) return 'Cancelled'
  const { date, time } = ride.trip
  return date + 'T' + time > wallTime(now) ? 'Upcoming' : 'Completed'
}

export function repeatRide(trip: Trip): Trip {
  return {
    ...trip,
    date: '',
    time: '',
    returnDate: '',
    returnTime: '',
    flight: '',
    ship: '',
    legs: trip.legs.map((leg) => ({ ...leg, date: '', time: '' })),
  }
}
