import { describe, expect, it } from 'vitest'
import { airport, fleet } from '../src/data/content'
import { initialTrip, updateTrip, capacityIssue, type Trip } from '../src/booking/model'
import {
  contactErrors,
  journeyErrors,
  pickupErrors,
  today,
  travellerErrors,
} from '../src/booking/validation'

const now = Date.parse('2026-12-25T04:00:00Z')
const trip: Trip = {
  ...initialTrip,
  pickup: 'SeaTac',
  destination: 'Pier 66',
  service: airport,
  date: '2026-12-25',
  time: '09:00',
  vehicle: 'sedan',
  flight: 'XX123',
}

describe('Pacific pickup time', () => {
  it('uses the Pacific date independently of system time', () => {
    expect(today(now)).toBe('2026-12-24')
    expect(pickupErrors('2026-12-24', '20:01', now)).toEqual({})
    expect(pickupErrors('2026-12-24', '19:59', now).time).toBeTruthy()
    expect(pickupErrors('2026-12-24', '20:00', now).time).toBeTruthy()
  })
  it('accounts for summer time', () => {
    const june = Date.parse('2027-06-30T16:00Z')
    expect(pickupErrors('2027-06-30', '08:59', june).time).toBeTruthy()
    expect(pickupErrors('2027-06-30', '09:01', june)).toEqual({})
  })
  it('rejects the skipped spring hour', () => {
    expect(pickupErrors('2027-03-14', '02:30', now).time).toMatch(/forward/)
    expect(pickupErrors('2027-03-14', '03:00', now)).toEqual({})
  })
  it('asks for an unambiguous fall time', () => {
    expect(pickupErrors('2027-11-07', '01:30', now).time).toMatch(/twice/)
    expect(pickupErrors('2027-11-07', '02:00', now)).toEqual({})
  })
  it('detects past and impossible dates', () => {
    expect(pickupErrors('2026-12-23', '08:00', now).date).toBeTruthy()
    expect(pickupErrors('2027-02-29', '25:00', now)).toHaveProperty('time')
    expect(pickupErrors('2027-02-29', '08:00', now)).toHaveProperty('date')
  })
})
describe('Journey draft', () => {
  it('accepts a one-way trip and defers service selection only for the quick planner', () => {
    expect(journeyErrors(trip, false, now)).toEqual({})
    expect(journeyErrors({ ...trip, service: '' }, true, now)).toEqual({})
    expect(journeyErrors({ ...trip, service: '' }, false, now)).toHaveProperty('service')
  })
  it('rejects blank and equivalent locations', () => {
    expect(journeyErrors({ ...trip, pickup: ' ' }, false, now)).toHaveProperty('pickup')
    expect(journeyErrors({ ...trip, pickup: ' Pier  66 ' }, false, now)).toHaveProperty(
      'destination',
    )
  })
  it.each(['-1', '0', '', '1.1', '1e3'])('rejects invalid passenger count %s', (passengers) => {
    expect(journeyErrors({ ...trip, passengers }, false, now)).toHaveProperty('passengers')
  })
  it('validates optional bag counts in the home planner', () => {
    expect(journeyErrors({ ...trip, bags: '1.5' }, true, now)).toHaveProperty('bags')
    expect(journeyErrors({ ...trip, bags: '0' }, true, now)).toEqual({})
  })
  it('requires a nonnegative bag count', () => {
    expect(journeyErrors({ ...trip, bags: '-1' }, false, now)).toHaveProperty('bags')
    expect(journeyErrors({ ...trip, bags: '' }, false, now)).toHaveProperty('bags')
  })
  it('keeps the service independent, clears stale fields and requires positive hours', () => {
    const hourly = updateTrip(trip, { mode: 'hourly', duration: '0' })
    expect(hourly).toMatchObject({ destination: '', service: airport })
    expect(journeyErrors(hourly, false, now)).toHaveProperty('duration')
    expect(journeyErrors({ ...hourly, duration: '1.5' }, false, now)).toEqual({})
    expect(updateTrip(hourly, { service: 'corporate-travel', mode: 'one-way' })).toMatchObject({
      flight: '',
      duration: '',
    })
  })
  it('preserves contact details across edits and invalidates only unsuitable choices', () => {
    const edited = updateTrip({ ...trip, first: 'Sample' }, { passengers: '3', bags: '2' })
    expect(edited).toMatchObject({ first: 'Sample', vehicle: 'sedan', flight: trip.flight })
    expect(updateTrip(edited, { bags: '3' }).vehicle).toBe('')
    expect(updateTrip(edited, { passengers: '4' }).vehicle).toBe('')
    expect(trip.passengers).toBe('1')
  })
  it('explains why no vehicle fits', () => {
    expect(fleet.every((v) => capacityIssue(v, { ...trip, bags: '100' }).includes('bags'))).toBe(
      true,
    )
  })
})
describe('Traveller and inquiry', () => {
  it('distinguishes optional phone from invalid phone', () => {
    expect(contactErrors({ phone: '', email: 'sample@example.com' }, true)).toEqual({})
    expect(contactErrors({ phone: 'bad', email: 'sample@example.com' }, true)).toHaveProperty(
      'phone',
    )
  })
  it('checks names, email and international phone', () => {
    expect(Object.keys(travellerErrors(trip)).sort()).toEqual(['email', 'first', 'last', 'phone'])
    expect(
      travellerErrors({
        ...trip,
        first: 'Alex',
        last: 'Sample',
        email: 'alex@example.org',
        phone: '+1 (206) 555-0100',
      }),
    ).toEqual({})
  })
})
