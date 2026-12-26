import { describe, expect, it } from 'vitest'
import { bagSpaces, initialTrip, updateTrip, type Trip } from '../src/booking/model'
import { journeyErrors } from '../src/booking/validation'
import { fare } from '../src/booking/pricing'
const now = Date.parse('2030-01-04T00:00:00Z')
const trip: Trip = {
  ...initialTrip,
  mode: 'multi-city',
  vehicle: 'sedan',
  pickup: 'SeaTac',
  destination: 'Bellevue',
  date: '2030-01-06',
  time: '08:00',
  legs: [{ pickup: 'Downtown Seattle', destination: 'Tacoma', date: '2030-01-06', time: '10:00' }],
}
describe('Multi-city itinerary', () => {
  it('prices each leg and applies extras once', () => {
    expect(journeyErrors(trip, false, now)).toEqual({})
    expect(fare({ ...trip, seats: 1 })?.total).toBe(9500 + 3 * 350 + 9500 + 19 * 350 + 1500)
  })
  it('requires every leg and checks identity by alias', () => {
    const draft = updateTrip({ ...trip, legs: [] }, { mode: 'multi-city' })
    expect(draft.legs[0].pickup).toBe('Bellevue')
    expect(fare(draft)).toBeUndefined()
    expect(
      journeyErrors(
        { ...draft, legs: [{ ...trip.legs[0], pickup: 'SEA', destination: 'SeaTac' }] },
        false,
        now,
      )['leg0-destination'],
    ).toBeTruthy()
  })
  it('requires increasing Pacific times over all rides', () => {
    const draft = { ...trip, legs: [...trip.legs, { ...trip.legs[0] }] }
    expect(journeyErrors(draft, false, now)['leg1-time']).toBeTruthy()
    draft.legs[1].date = '2030-01-07'
    expect(journeyErrors(draft, false, now)).toEqual({})
    expect(
      journeyErrors(
        { ...trip, legs: [{ ...trip.legs[0], date: '2030-03-10', time: '02:30' }] },
        false,
        now,
      )['leg0-time'],
    ).toBeTruthy()
  })
  it('removes stale legs when switching modes', () => {
    const result = updateTrip(trip, { mode: 'one-way' })
    expect(result.legs).toHaveLength(0)
    expect(fare(result)?.total).toBe(10550)
  })
})
describe('Luggage', () => {
  it('counts checked bags, carry-ons and oversized items when selecting a vehicle', () => {
    const draft = updateTrip(trip, { bags: '1', personal: '2', carryOns: '2' })
    expect(bagSpaces(draft)).toBe(2)
    expect(draft.vehicle).toBe('sedan')
    const larger = updateTrip(draft, { carryOns: '3', oversized: ['Stroller'] })
    expect(bagSpaces(larger)).toBe(5)
    expect(larger.vehicle).toBe('')
  })
  it('validates numeric entries', () => {
    const errors = journeyErrors({ ...trip, personal: '-1', carryOns: '1.2' }, false, now)
    expect(errors.personal).toBeTruthy()
    expect(errors.carryOns).toBeTruthy()
  })
})
