export type Category = 'Airport' | 'Hotel' | 'Cruise terminal' | 'Landmark' | 'City' | 'Address'
export type Place = { id: string; name: string; category: Category; aliases?: string[] }
export const locations: Place[] = [
  {
    id: 'sea',
    name: 'Seattle-Tacoma International Airport',
    category: 'Airport',
    aliases: ['SeaTac', 'SEA', 'Sea-Tac', 'Seattle Airport'],
  },
  {
    id: 'pae',
    name: 'Paine Field Airport',
    category: 'Airport',
    aliases: ['PAE', 'Everett Airport'],
  },
  { id: 'downtown', name: 'Downtown Seattle', category: 'City', aliases: ['Seattle'] },
  { id: 'bellevue', name: 'Bellevue', category: 'City' },
  { id: 'redmond', name: 'Redmond', category: 'City' },
  { id: 'tacoma', name: 'Tacoma', category: 'City' },
  { id: 'kirkland', name: 'Kirkland', category: 'City' },
  { id: 'everett', name: 'Everett', category: 'City' },
  { id: 'water', name: 'Seattle Waterfront', category: 'Landmark' },
  { id: 'center', name: 'Seattle Center', category: 'Landmark' },
  { id: 'needle', name: 'Space Needle', category: 'Landmark' },
  {
    id: 'pier66',
    name: 'Pier 66',
    category: 'Cruise terminal',
    aliases: ['Bell Street Cruise Terminal', 'Pier 66 – Bell Street'],
  },
  {
    id: 'pier91',
    name: 'Pier 91',
    category: 'Cruise terminal',
    aliases: ['Smith Cove Cruise Terminal', 'Pier 91 – Smith Cove'],
  },
  { id: 'station', name: 'King Street Station', category: 'Landmark' },
  { id: 'convention', name: 'Seattle Convention Center', category: 'Landmark' },
  { id: 'four', name: 'Four Seasons Hotel Seattle', category: 'Hotel' },
  { id: 'fairmont', name: 'Fairmont Olympic Hotel', category: 'Hotel' },
  {
    id: 'pike',
    name: '85 Pike Street, Seattle',
    category: 'Address',
    aliases: ['Pike Place Market'],
  },
]
const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
function names(place: Place) {
  return [place.name, ...(place.aliases ?? [])].map(normalize)
}
export function findPlace(value: string) {
  return locations.find((place) => names(place).includes(normalize(value)))
}
export function samePlace(a: string, b: string) {
  return normalize(a) === normalize(b) || (!!findPlace(a) && findPlace(a) === findPlace(b))
}
export function suggestions(value: string) {
  const q = normalize(value)
  return locations.filter((p) =>
    [...names(p), normalize(p.category)].some((key) => key.includes(q)),
  )
}

// Fictional direct journeys. Miles and minutes are independent of live road conditions.
const routes: Record<string, [number, number]> = {
  'sea-downtown': [15, 30],
  'sea-bellevue': [18, 32],
  'sea-redmond': [24, 42],
  'sea-tacoma': [22, 35],
  'sea-kirkland': [22, 38],
  'sea-everett': [42, 65],
  'sea-water': [15, 28],
  'sea-center': [17, 38],
  'sea-needle': [17, 36],
  'sea-pier66': [16, 34],
  'sea-pier91': [19, 42],
  'sea-station': [14, 25],
  'sea-convention': [16, 32],
  'sea-four': [15, 32],
  'sea-fairmont': [15, 30],
  'sea-pike': [16, 33],
  'downtown-bellevue': [11, 22],
  'downtown-kirkland': [14, 28],
  'downtown-redmond': [17, 34],
  'downtown-tacoma': [34, 52],
  'downtown-everett': [29, 46],
  'downtown-pier66': [2, 10],
  'downtown-pier91': [5, 18],
  'downtown-water': [2, 10],
  'downtown-needle': [2, 12],
  'downtown-pae': [25, 42],
  'four-pier66': [2, 10],
  'fairmont-pier91': [5, 18],
  'bellevue-pier66': [12, 27],
  'bellevue-pier91': [16, 35],
  'bellevue-redmond': [9, 18],
}
export function routeEstimate(from: string, to: string) {
  const a = findPlace(from)?.id,
    b = findPlace(to)?.id
  const route = routes[a + '-' + b] ?? routes[b + '-' + a]
  const [miles, minutes] = route ?? [15, 30]
  return { miles, minutes, fallback: !route }
}
