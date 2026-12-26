import type { VehicleId } from '../data/content'
import { routeEstimate, samePlace } from '../data/locations'
import { greetingLeg, type Trip } from './model'

// Rates in USD cents. No taxes, mandatory tip or real availability data.
export const rates = {
  sedan: { base: 9500, included: 15, mile: 350, hour: 11000 },
  suv: { base: 13500, included: 15, mile: 450, hour: 14500 },
  van: { base: 19500, included: 15, mile: 600, hour: 19500 },
} satisfies Record<VehicleId, { base: number; included: number; mile: number; hour: number }>
export const extras = { greet: 2500, seat: 1500, stop: 2000, maxSeats: 3, maxStops: 3 }
export const tips = ['none', '10', '15', '20', 'custom'] as const
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const money = (cents: number) => usd.format(cents / 100)
export type Charge = { label: string; cents: number }

export function tipCents(value: string) {
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(value)) return
  const [whole, part = ''] = value.split('.')
  return Number(whole) * 100 + Number(part.padEnd(2, '0'))
}
export function validHours(value: string) {
  return (
    /^\d+(\.\d{1,2})?$/.test(value) &&
    +value >= 0.25 &&
    +value <= 24 &&
    Number.isInteger(+value * 4)
  )
}
export function additions(trip: Trip) {
  const items: Charge[] = []
  const leg = greetingLeg(trip)
  if (leg && trip.greet)
    items.push({
      label: 'Meet & greet' + (leg === 'return' ? ' · return' : ''),
      cents: extras.greet,
    })
  if (trip.seats)
    items.push({ label: 'Child seat × ' + trip.seats, cents: extras.seat * trip.seats })
  if (trip.mode !== 'hourly' && trip.stops.length)
    items.push({
      label: 'Extra stop × ' + trip.stops.length,
      cents: extras.stop * trip.stops.length,
    })
  if (trip.mode === 'round-trip' && trip.returnStops.length)
    items.push({
      label: 'Return stop × ' + trip.returnStops.length,
      cents: extras.stop * trip.returnStops.length,
    })
  return items
}

export function fare(trip: Trip, id = trip.vehicle) {
  if (!id) return
  const rate = rates[id]
  const lines: Charge[] = []
  function leg(from: string, to: string, label: string) {
    const { miles } = routeEstimate(from, to)
    const extraMiles = Math.max(0, miles - rate.included)
    lines.push({ label: label + ' · first ' + rate.included + ' mi', cents: rate.base })
    if (extraMiles)
      lines.push({ label: extraMiles + ' mi × ' + money(rate.mile), cents: extraMiles * rate.mile })
  }
  if (trip.mode === 'hourly') {
    if (!validHours(trip.duration)) return
    lines.push({
      label: trip.duration + ' hr × ' + money(rate.hour),
      cents: Math.round((rate.hour * (+trip.duration * 4)) / 4),
    })
  } else {
    if (!trip.pickup.trim() || !trip.destination.trim() || samePlace(trip.pickup, trip.destination))
      return
    if (trip.mode === 'multi-city') {
      if (
        !trip.legs.length ||
        trip.legs.some(
          (l) => !l.pickup.trim() || !l.destination.trim() || samePlace(l.pickup, l.destination),
        )
      )
        return
      leg(trip.pickup, trip.destination, 'Ride 1')
      trip.legs.forEach((l, i) => leg(l.pickup, l.destination, 'Ride ' + (i + 2)))
    } else leg(trip.pickup, trip.destination, trip.mode === 'round-trip' ? 'Outbound' : 'Base fare')
    if (trip.mode === 'round-trip') leg(trip.destination, trip.pickup, 'Return')
  }
  lines.push(...additions(trip))
  const subtotal = lines.reduce((sum, item) => sum + item.cents, 0)
  const custom = trip.gratuity === 'custom'
  const tip = custom
    ? (tipCents(trip.customTip) ?? 0)
    : trip.gratuity === 'none'
      ? 0
      : Math.round((subtotal * Number(trip.gratuity)) / 100)
  if (trip.gratuity !== 'none')
    lines.push({ label: 'Gratuity' + (custom ? '' : ' · ' + trip.gratuity + '%'), cents: tip })
  return { lines, total: subtotal + tip }
}
