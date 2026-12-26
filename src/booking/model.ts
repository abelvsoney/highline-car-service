import { airport, fleet, type Vehicle, type VehicleId } from '../data/content'
import { findPlace, locations } from '../data/locations'

export type Leg = { pickup: string; destination: string; date: string; time: string }
export const newLeg = (pickup = ''): Leg => ({ pickup, destination: '', date: '', time: '' })
export const oversizedItems = ['Stroller', 'Golf clubs', 'Skis', 'Mobility aid', 'Other'] as const
export type Oversize = (typeof oversizedItems)[number]

export type Trip = {
  service: string
  manualService: boolean
  mode: 'one-way' | 'hourly' | 'round-trip' | 'multi-city'
  legs: Leg[]
  carryOns: string
  personal: string
  oversized: Oversize[]
  pickup: string
  destination: string
  duration: string
  date: string
  time: string
  returnDate: string
  returnTime: string
  passengers: string
  bags: string
  flight: string
  ship: string
  itinerary: string
  vehicle: VehicleId | ''
  greet: boolean
  seats: number
  stops: string[]
  returnStops: string[]
  gratuity: 'none' | '10' | '15' | '20' | 'custom'
  customTip: string
  first: string
  last: string
  email: string
  code: string
  phone: string
  company: string
  notes: string
}
export const standard = 'private-transfer'
export const cruise = 'cruise-transfers'
export const hourly = 'hourly-chauffeur'
export const initialTrip: Trip = {
  service: standard,
  manualService: false,
  mode: 'one-way',
  pickup: '',
  destination: '',
  duration: '',
  date: '',
  time: '',
  returnDate: '',
  returnTime: '',
  passengers: '1',
  bags: '0',
  carryOns: '0',
  personal: '0',
  oversized: [],
  legs: [],
  flight: '',
  ship: '',
  itinerary: '',
  vehicle: '',
  greet: false,
  seats: 0,
  stops: [],
  returnStops: [],
  gratuity: 'none',
  customTip: '',
  first: '',
  last: '',
  phone: '',
  code: '+1',
  email: '',
  company: '',
  notes: '',
}

// For comparison only. Two cabin bags use one standard luggage space.
export function bagSpaces(trip: Trip) {
  return Number(trip.bags) + Math.ceil(Number(trip.carryOns) / 2) + trip.oversized.length * 2
}
export function luggageText(trip: Trip) {
  return [
    trip.bags + ' checked ' + (+trip.bags === 1 ? 'bag' : 'bags'),
    +trip.carryOns && trip.carryOns + ' carry-on' + (+trip.carryOns === 1 ? '' : 's'),
    +trip.personal && trip.personal + ' personal item' + (+trip.personal === 1 ? '' : 's'),
    ...trip.oversized,
  ]
    .filter(Boolean)
    .join(', ')
}
export function modeName(trip: Pick<Trip, 'mode'>) {
  return {
    hourly: 'Hourly',
    'round-trip': 'Round trip',
    'one-way': 'One-way',
    'multi-city': 'Multi-city',
  }[trip.mode]
}
export function capacityIssue(vehicle: Vehicle, trip: Trip) {
  const issues = []
  if (+trip.passengers > vehicle.seats) issues.push(vehicle.seats + ' passengers')
  if (bagSpaces(trip) > vehicle.bags) issues.push(vehicle.bags + ' bags')
  return issues.length ? 'Maximum ' + issues.join(' and ') + '.' : ''
}

export function terminalType(trip: Trip) {
  if (trip.mode === 'hourly') return
  if (trip.service === airport) return 'Airport'
  if (trip.service === cruise) return 'Cruise terminal'
}
export function terminalEnd(trip: Trip) {
  const type = terminalType(trip)
  if (!type) return
  if (findPlace(trip.destination)?.category === type && findPlace(trip.pickup)?.category !== type)
    return 'destination'
  return 'pickup'
}
export function greetingLeg(trip: Trip) {
  const eligible = (address: string) =>
    ['Airport', 'Cruise terminal'].includes(findPlace(address)?.category ?? '')
  if (trip.mode === 'hourly') return
  if (eligible(trip.pickup)) return 'outbound'
  if (trip.mode === 'round-trip' && eligible(trip.destination)) return 'return'
}

export function updateTrip(previous: Trip, change: Partial<Trip>): Trip {
  const next = { ...previous, ...change }
  if (
    next.mode === 'multi-city' &&
    change.destination !== undefined &&
    !change.legs &&
    (!next.legs[0]?.pickup || next.legs[0].pickup === previous.destination) &&
    next.legs.length
  ) {
    next.legs = next.legs.map((leg, i) => (i === 0 ? { ...leg, pickup: next.destination } : leg))
  }
  if (change.service === hourly) next.mode = 'hourly'
  else if (change.service && next.mode === 'hourly') next.mode = 'one-way'
  if (next.mode !== 'hourly' && next.service === hourly) next.service = standard
  const type = terminalType(next)
  if (change.service && type) {
    const end = terminalEnd(next)!
    const place = findPlace(next[end])
    if (place?.category === type) next[end] = place.name
    else {
      const terminal = locations.find((p) => p.category === type)!
      const previousEnd = terminalEnd(previous)
      const replace = previousEnd ?? (next.pickup && !next.destination ? 'destination' : 'pickup')
      next[replace] = terminal.name
    }
  }
  if (next.mode === 'hourly') {
    next.destination = ''
    next.stops = []
  } else next.duration = ''
  if (next.mode !== 'multi-city') next.legs = []
  else if (!next.legs.length) next.legs = [newLeg(next.destination)]
  if (next.mode !== 'round-trip') {
    next.returnDate = ''
    next.returnTime = ''
    next.returnStops = []
  }
  if (terminalType(next) !== 'Airport') next.flight = ''
  if (terminalType(next) !== 'Cruise terminal') next.ship = ''
  if (!greetingLeg(next)) next.greet = false
  if (next.gratuity !== 'custom') next.customTip = ''
  const vehicle = fleet.find((v) => v.id === next.vehicle)
  if (vehicle && capacityIssue(vehicle, next)) next.vehicle = ''
  return next
}
export function detectService(trip: Trip) {
  if (
    trip.manualService ||
    trip.mode === 'hourly' ||
    ![standard, airport, cruise].includes(trip.service)
  )
    return trip.service
  const categories = [trip.pickup, trip.destination].map((address) => findPlace(address)?.category)
  return categories.includes('Airport')
    ? airport
    : categories.includes('Cruise terminal')
      ? cruise
      : standard
}
export function vehiclePrompt(trip: Trip) {
  const load = [trip.passengers + (+trip.passengers === 1 ? ' passenger' : ' passengers')]
  if (bagSpaces(trip)) load.push(bagSpaces(trip) + ' luggage spaces')
  return (
    'Your previous vehicle no longer fits. Choose a vehicle with room for ' +
    load.join(' and ') +
    '.'
  )
}
