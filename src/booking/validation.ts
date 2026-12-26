import { samePlace, findPlace } from '../data/locations'
import { standard, terminalType, terminalEnd, capacityIssue } from './model'
import { extras, tipCents, validHours } from './pricing'
import { fleet, services } from '../data/content'
import type { Trip, Leg } from './model'

export type Errors = Partial<
  Record<
    | keyof Trip
    | 'name'
    | 'password'
    | 'message'
    | 'inquiry'
    | 'direction'
    | `leg${number}-${keyof Leg}`
    | `stop${number}`
    | `returnStop${number}`,
    string
  >
>

const pacific = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function wallTime(date: number) {
  const parts = Object.fromEntries(pacific.formatToParts(date).map((p) => [p.type, p.value]))
  return parts.year + '-' + parts.month + '-' + parts.day + 'T' + parts.hour + ':' + parts.minute
}

export function today(now = Date.now()) {
  return wallTime(now).slice(0, 10)
}

// Offer a convenient valid starting point without committing a pickup on the user's behalf.
export function suggestedTime(date: string, after = '', now = Date.now()) {
  const wall = wallTime(now)
  const current = date === wall.slice(0, 10) ? wall.slice(11) : ''
  const lower = current > after ? current : after
  if (!lower) return '09:00'
  const [hours, minutes] = lower.split(':').map(Number)
  for (let i = hours * 60 + minutes + 1; i < 1440; i++) {
    // In the last quarter hour only individual minutes remain.
    if (i % 15 !== 0 && i < 23 * 60 + 45) continue
    const time = String(Math.floor(i / 60)).padStart(2, '0') + ':' + String(i % 60).padStart(2, '0')
    if (!pickupErrors(date, time, now).time) return time
  }
  return '23:59'
}

// Round-trip both contemporary Pacific offsets. A gap has no match and a fold has two.
export function pickupErrors(date: string, time: string, now = Date.now()): Errors {
  const errors: Errors = {}
  if (
    !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    errors.date = 'Choose a valid pickup date.'
  else if (date < today(now)) errors.date = 'Choose today or a future date in Pacific Time.'
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) errors.time = 'Choose a pickup time.'
  if (errors.date || errors.time) return errors
  const local = date + 'T' + time
  const matches = ['-07:00', '-08:00']
    .map((offset) => Date.parse(local + offset))
    .filter((value) => wallTime(value) === local)
  if (!matches.length) errors.time = 'Clocks jump forward then. Choose a different hour.'
  else if (matches.length > 1)
    errors.time = 'This hour occurs twice. Choose a time outside the repeated hour.'
  else if (matches[0] <= now) errors.time = 'Choose a later pickup time in Pacific Time.'
  return errors
}

const isCount = (value: string, min: number) =>
  /^\d+$/.test(value) && Number.isSafeInteger(+value) && +value >= min

export function journeyErrors(trip: Trip, quick = false, now = Date.now()) {
  const errors: Errors = pickupErrors(trip.date, trip.time, now)
  if (!quick && trip.service !== standard && !services.some((s) => s.slug === trip.service))
    errors.service = 'Select a service.'
  if (!trip.pickup.trim()) errors.pickup = 'Enter a pickup location.'
  const type = terminalType(trip),
    end = terminalEnd(trip)
  if (!quick && end && findPlace(trip[end])?.category !== type) errors[end] = 'Choose a terminal.'
  if (trip.mode !== 'hourly') {
    if (!trip.destination.trim()) errors.destination = 'Enter a destination.'
    else if (samePlace(trip.pickup, trip.destination))
      errors.destination = 'Choose a different destination.'
  } else if (!validHours(trip.duration))
    errors.duration = 'Choose 0.25 to 24 hours in 15-minute increments.'
  if (trip.mode === 'round-trip') {
    const returning = pickupErrors(trip.returnDate, trip.returnTime, now)
    if (returning.date) errors.returnDate = returning.date.replace('pickup', 'return')
    if (returning.time) errors.returnTime = returning.time.replace('pickup', 'return')
    if (!errors.date && !errors.returnDate) {
      if (trip.returnDate < trip.date) errors.returnDate = 'Choose the pickup date or a later date.'
      else if (
        trip.returnDate === trip.date &&
        !errors.time &&
        !errors.returnTime &&
        trip.returnTime <= trip.time
      )
        errors.returnTime = 'Choose a return time after pickup.'
    }
  }
  if (trip.mode === 'multi-city') {
    if (!trip.legs.length) errors.legs = 'Add a second journey.'
    trip.legs.forEach((leg, i) => {
      const previous = trip.legs[i - 1] ?? trip
      const timing = pickupErrors(leg.date, leg.time, now)
      if (!leg.pickup.trim()) errors[`leg${i}-pickup`] = 'Enter a pickup location.'
      if (!leg.destination.trim() || samePlace(leg.pickup, leg.destination))
        errors[`leg${i}-destination`] = 'Enter a different destination.'
      if (timing.date || leg.date < previous.date)
        errors[`leg${i}-date`] = timing.date || 'Choose the same day or a later date.'
      if (timing.time || (leg.date === previous.date && leg.time <= previous.time))
        errors[`leg${i}-time`] = timing.time || 'Choose a time after the previous pickup.'
    })
  }
  if (!quick)
    for (const key of ['carryOns', 'personal'] as const)
      if (!isCount(trip[key], 0)) errors[key] = 'Enter a whole number of zero or more.'
  if (!isCount(trip.passengers, 1))
    errors.passengers = 'Enter at least one passenger, using whole numbers.'
  if (!isCount(trip.bags, 0)) errors.bags = 'Enter zero or more bags, using whole numbers.'
  return errors
}

export function contactErrors({ email, phone }: Pick<Trip, 'email' | 'phone'>, optional = false) {
  const errors: Errors = {}
  if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email.trim()))
    errors.email = 'Enter an email address, including the domain.'
  const digits = phone.replace(/\D/g, '')
  if (
    (!optional || phone.trim()) &&
    (!/^\+?[\d\s().-]+$/.test(phone.trim()) || digits.length < 7 || digits.length > 15)
  )
    errors.phone = 'Enter a phone number with 7 to 15 digits.'
  return errors
}

export function travellerErrors(trip: Trip) {
  const errors = contactErrors(trip)
  if (!/^\+[1-9]\d{0,2}$/.test(trip.code)) errors.code = 'Use + and 1 to 3 digits.'
  const phone = trip.phone.trim()
  const national = phone.startsWith(trip.code) ? phone.slice(trip.code.length) : phone
  const digits = national.replace(/\D/g, '').length
  if (phone && (national.startsWith('+') || digits + trip.code.length - 1 > 15))
    errors.phone = 'Enter the phone number without the country code.'
  else if (digits < 7) errors.phone = 'Enter at least 7 digits after the country code.'
  if (!trip.first.trim()) errors.first = 'Enter your first name.'
  if (!trip.last.trim()) errors.last = 'Enter your last name.'
  return errors
}
export function extraErrors(trip: Trip) {
  const errors: Errors = {}
  if (trip.gratuity === 'custom' && tipCents(trip.customTip) === undefined)
    errors.customTip = 'Enter $0 to $9,999.99 with up to two decimal places.'
  if (trip.seats > Math.min(extras.maxSeats, +trip.passengers))
    errors.seats = 'Choose no more child seats than passengers.'
  function checkStops(values: string[], prefix: 'stop' | 'returnStop') {
    values.forEach((value, i) => {
      if (!value.trim()) errors[`${prefix}${i}`] = 'Enter an address or remove this stop.'
      else if (
        [trip.pickup, trip.destination, ...values.slice(0, i)].some((p) => samePlace(p, value))
      )
        errors[`${prefix}${i}`] = 'Choose a different stop.'
    })
  }
  if (trip.mode !== 'hourly') checkStops(trip.stops, 'stop')
  if (trip.mode === 'round-trip') checkStops(trip.returnStops, 'returnStop')
  return errors
}
export function firstIncomplete(trip: Trip, now = Date.now()) {
  if (Object.keys(journeyErrors(trip, false, now)).length) return 0
  const vehicle = fleet.find((v) => v.id === trip.vehicle)
  if (!vehicle || capacityIssue(vehicle, trip)) return 1
  if (Object.keys(extraErrors(trip)).length) return 2
  if (Object.keys(travellerErrors(trip)).length) return 3
  return 4
}
