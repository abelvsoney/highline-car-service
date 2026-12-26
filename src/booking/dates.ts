// Calendar math uses UTC day boundaries. The resulting strings represent Seattle wall time.
export const two = (n: number) => String(n).padStart(2, '0')
export const dayKey = (date: Date) => date.toISOString().slice(0, 10)
export const addDays = (day: string, count: number) =>
  dayKey(new Date(Date.parse(day) + count * 86400000))
export function moveMonth(day: string, count: number) {
  const d = new Date(day)
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + count, 1)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + count + 1, 0))
  return addDays(dayKey(new Date(next)), Math.min(d.getUTCDate(), last.getUTCDate()) - 1)
}
export function displayDay(date: string, format: 'full' | 'medium' = 'medium') {
  return new Date(date).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: format })
}
export function displayTime(time: string) {
  const [h, m] = time.split(':')
  return (+h % 12 || 12) + ':' + m + (+h >= 12 ? ' PM' : ' AM')
}
export function clockValue(hour: string, minute: string, pm: boolean) {
  if (
    !/^\d{1,2}$/.test(hour) ||
    +hour < 1 ||
    +hour > 12 ||
    !/^\d{1,2}$/.test(minute) ||
    +minute > 59
  )
    return ''
  return two((+hour % 12) + (pm ? 12 : 0)) + ':' + two(+minute)
}
