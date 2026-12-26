import { expect, test } from 'vitest'
import { sampleAccount, repeatRide, rideStatus } from '../src/account/model'
import { firstIncomplete } from '../src/booking/validation'
import { fare } from '../src/booking/pricing'

test('Sample rides have valid details and an itemized estimate', () => {
  const { rides } = sampleAccount()
  expect(rides.map((r) => rideStatus(r))).toEqual(['Upcoming', 'Completed', 'Cancelled'])
  expect(firstIncomplete(rides[0].trip)).toBe(4)
  expect(fare(rides[0].trip)?.total).toBe(18400)
})

test('Ride status follows Seattle wall time at a date boundary and respects cancellation', () => {
  const [ride] = sampleAccount().rides
  ride.trip.date = '2035-09-10'
  ride.trip.time = '00:15'
  const pickup = Date.parse('2035-09-10T07:15:00Z')
  expect(rideStatus(ride, pickup - 60000)).toBe('Upcoming')
  expect(rideStatus(ride, pickup)).toBe('Completed')
  expect(rideStatus({ ...ride, cancelled: true }, pickup)).toBe('Cancelled')
})

test('Rebooking preserves route and vehicle but clears old flight and every pickup time', () => {
  const [ride] = sampleAccount().rides
  const saved = {
    ...ride.trip,
    mode: 'multi-city' as const,
    flight: 'AS123',
    legs: [
      { pickup: 'Downtown Seattle', destination: 'Bellevue', date: ride.trip.date, time: '21:00' },
    ],
  }
  const next = repeatRide(saved)
  expect(next).toMatchObject({
    date: '',
    time: '',
    flight: '',
    vehicle: 'suv',
    legs: [{ pickup: 'Downtown Seattle', destination: 'Bellevue', date: '', time: '' }],
  })
  expect(saved.legs[0].time).toBe('21:00')
  const round = repeatRide({
    ...ride.trip,
    mode: 'round-trip',
    returnDate: ride.trip.date,
    returnTime: '17:15',
  })
  expect([round.returnDate, round.returnTime]).toEqual(['', ''])
})
