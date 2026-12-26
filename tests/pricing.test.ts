import { describe, expect, it } from 'vitest'
import {
  initialTrip,
  updateTrip,
  type Trip,
  cruise,
  hourly,
  terminalEnd,
} from '../src/booking/model'
import { fare, money, tipCents } from '../src/booking/pricing'
import {
  extraErrors,
  firstIncomplete,
  journeyErrors,
  travellerErrors,
} from '../src/booking/validation'
import { routeEstimate, suggestions, samePlace } from '../src/data/locations'
import { airport } from '../src/data/content'

const now = Date.parse('2030-01-01T12:00Z')
const trip: Trip = {
  ...initialTrip,
  pickup: 'SEA',
  destination: 'Downtown Seattle',
  date: '2030-02-12',
  time: '14:30',
  vehicle: 'sedan',
  first: 'Alex',
  last: 'Morgan',
  phone: '206-555-0142',
  email: 'alex@example.com',
}
const round: Trip = {
  ...trip,
  destination: 'Bellevue',
  mode: 'round-trip',
  returnDate: trip.date,
  returnTime: '18:00',
}
const price = (changes: Partial<Trip>) => fare({ ...trip, ...changes })?.total

describe('Illustrative fares in cents', () => {
  it('includes up to 15 miles', () => {
    expect(price({})).toBe(9500)
    expect(price({ destination: 'King Street Station' })).toBe(9500)
    expect(price({ destination: 'Bellevue' })).toBe(10550)
  })
  it('applies the selected vehicle rate to the same route', () => {
    expect(fare(round, 'suv')?.total).toBe(29700)
    expect(fare(round, 'van')?.total).toBe(42600)
    expect(fare(round)?.total).toBe(21100)
  })
  it('itemizes each leg and only applies the correct stops and greeting', () => {
    const result = fare({
      ...round,
      pickup: 'Bellevue',
      destination: 'SEA',
      greet: true,
      stops: ['A'],
      returnStops: ['B', 'C'],
    })
    expect(result?.lines.map((l) => l.cents)).toEqual([9500, 1050, 9500, 1050, 2500, 2000, 4000])
    expect(result?.lines[4].label).toMatch(/return/)
    expect(result?.total).toBe(29600)
  })
  it('prices fractional hours independently of mileage and hidden fields', () => {
    expect(
      price({
        mode: 'hourly',
        duration: '1.25',
        greet: true,
        stops: ['A'],
        returnStops: ['B'],
        vehicle: 'suv',
      }),
    ).toBe(18125)
    expect(price({ mode: 'hourly', duration: '2', seats: 1, vehicle: 'van' })).toBe(40500)
  })
  it('charges per seat and returns to base after removal', () => {
    const added = updateTrip(trip, {
      passengers: '3',
      seats: 3,
      greet: true,
      stops: ['A'],
      gratuity: '10',
    })
    expect(fare(added)?.total).toBe(20350)
    expect(
      fare(updateTrip(added, { seats: 0, greet: false, stops: [], gratuity: 'none' }))?.total,
    ).toBe(9500)
  })
  it('rounds percentages once to the nearest cent and accepts precise custom amounts', () => {
    expect(price({ destination: 'Bellevue', gratuity: '15' })).toBe(12133)
    expect(price({ gratuity: 'custom', customTip: '12.05' })).toBe(10705)
    expect(price({ gratuity: '20' })).toBe(11400)
    expect(tipCents('1.1')).toBe(110)
    expect(money(120005)).toBe('$1,200.05')
  })
  it('omits estimates when required inputs are missing', () => {
    expect(price({ vehicle: '' })).toBeUndefined()
    expect(price({ pickup: '' })).toBeUndefined()
    expect(price({ mode: 'hourly', duration: '0' })).toBeUndefined()
  })
  it('drops charges for irrelevant or removed extras', () => {
    expect(price({ pickup: 'Redmond', greet: true, returnStops: ['A'], customTip: '99' })).toBe(
      10200,
    )
    expect(
      updateTrip(
        { ...round, returnStops: ['A'], stops: ['B'], flight: 'HL01', greet: true },
        { service: hourly },
      ),
    ).toMatchObject({
      mode: 'hourly',
      flight: '',
      greet: false,
      returnStops: [],
      stops: [],
      returnDate: '',
      returnTime: '',
    })
  })
})

describe('Booking dependencies', () => {
  it('searches aliases and resolves direct estimates in either direction', () => {
    expect(suggestions('sea tac')[0].id).toBe('sea')
    expect(suggestions('no such address')).toHaveLength(0)
    expect(samePlace('Seattle-Tacoma International Airport', 'SEA')).toBe(true)
    expect(routeEstimate('SeaTac', 'Bellevue')).toEqual(routeEstimate('Bellevue', 'SEA'))
    expect(routeEstimate('Home', 'Office')).toEqual({ miles: 15, minutes: 30, fallback: true })
  })
  it('checks terminal direction and hidden fields on a service change', () => {
    const outbound = updateTrip(initialTrip, { service: airport })
    const toAirport = updateTrip(outbound, {
      pickup: 'Hotel',
      destination: outbound.pickup,
      flight: 'HL12',
    })
    expect(terminalEnd(toAirport)).toBe('destination')
    expect(updateTrip(toAirport, { service: cruise }).flight).toBe('')
    expect(journeyErrors({ ...trip, destination: 'SeaTac' }, false, now).destination).toBeTruthy()
  })
  it('requires a valid later return only on round trips', () => {
    expect(journeyErrors(round, false, now)).toEqual({})
    expect(
      journeyErrors({ ...round, returnDate: '2030-02-11' }, false, now).returnDate,
    ).toBeTruthy()
    expect(journeyErrors({ ...round, returnTime: trip.time }, false, now).returnTime).toBeTruthy()
    expect(journeyErrors({ ...round, returnTime: '13:30' }, false, now).returnTime).toBeTruthy()
    expect(journeyErrors({ ...trip, returnDate: 'invalid' }, false, now)).toEqual({})
  })
  it.each(['0', '-3', '1.1', '24.25', 'NaN', ''])('rejects invalid duration %s', (duration) => {
    expect(journeyErrors({ ...trip, mode: 'hourly', duration }, false, now).duration).toBeTruthy()
  })
  it.each(['', '-1', '3.001', '10000', '1e2'])(
    'rejects invalid custom gratuity %s',
    (customTip) => {
      expect(extraErrors({ ...trip, gratuity: 'custom', customTip }).customTip).toBeTruthy()
    },
  )
  it('checks stops, excess seats and email or phone errors', () => {
    expect(extraErrors({ ...round, stops: ['SEA'], returnStops: [''], seats: 2 })).toMatchObject({
      stop0: expect.any(String),
      returnStop0: expect.any(String),
      seats: expect.any(String),
    })
    expect(travellerErrors({ ...trip, email: 'bad@', code: '123', phone: '0' })).toHaveProperty(
      'email',
    )
    expect(travellerErrors({ ...trip, code: '+0' }).code).toBeTruthy()
  })
  it('finds the earliest invalid step before payment', () => {
    expect(firstIncomplete(trip, now)).toBe(4)
    expect(firstIncomplete({ ...trip, date: '2025-01-01' }, now)).toBe(0)
    expect(firstIncomplete({ ...trip, bags: '11' }, now)).toBe(1)
    expect(firstIncomplete({ ...trip, passengers: '5' }, now)).toBe(1)
    expect(firstIncomplete({ ...trip, stops: [''] }, now)).toBe(2)
    expect(firstIncomplete({ ...trip, email: '' }, now)).toBe(3)
  })
})
