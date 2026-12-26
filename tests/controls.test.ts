import { describe, expect, it } from 'vitest'
import { addDays, clockValue, moveMonth, displayTime } from '../src/booking/dates'
import { suggestedTime } from '../src/booking/validation'
import { initialTrip, detectService, standard, cruise } from '../src/booking/model'
import { airport } from '../src/data/content'
describe('Calendar navigation and time input', () => {
  it('crosses year and month boundaries without changing day at DST', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15')
    expect(moveMonth('2028-01-31', 1)).toBe('2028-02-29')
    expect(moveMonth('2028-02-29', 12)).toBe('2029-02-28')
    expect(moveMonth('2027-03-31', -1)).toBe('2027-02-28')
  })
  it('handles noon, midnight and minute precision', () => {
    expect(clockValue('12', '0', false)).toBe('00:00')
    expect(clockValue('12', '01', true)).toBe('12:01')
    expect(clockValue('3', '7', true)).toBe('15:07')
    expect(displayTime('00:00')).toBe('12:00 AM')
    expect(displayTime('14:09')).toBe('2:09 PM')
    expect(clockValue('00', '30', true)).toBe('')
    expect(clockValue('09', '60', false)).toBe('')
  })
  it('suggests a later quarter hour in Pacific Time and avoids gaps and repeated hours', () => {
    expect(suggestedTime('2027-03-14', '', Date.parse('2027-03-14T09:55:00Z'))).toBe('03:00')
    expect(suggestedTime('2027-11-07', '', Date.parse('2027-11-07T07:58:00Z'))).toBe('02:00')
    expect(suggestedTime('2027-09-01', '14:17', Date.parse('2027-07-01T15:00Z'))).toBe('14:30')
  })
})
describe('Service recognition', () => {
  it('recognizes both directions and respects a manual choice', () => {
    expect(detectService({ ...initialTrip, pickup: 'SEA' })).toBe(airport)
    expect(detectService({ ...initialTrip, destination: 'Pier 91' })).toBe(cruise)
    expect(detectService({ ...initialTrip, destination: 'SEA', manualService: true })).toBe(
      standard,
    )
    expect(detectService({ ...initialTrip, pickup: 'SEA', service: 'corporate-travel' })).toBe(
      'corporate-travel',
    )
  })
})
