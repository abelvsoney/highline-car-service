export const reservationsPhone = '(206) 555-0123'

export const fleet = [
  {
    id: 'sedan',
    name: 'Executive Sedan',
    model: 'Mercedes-Benz S-Class',
    seats: 3,
    bags: 2,
    features: 'Leather seating, rear climate controls and a folding armrest.',
    use: 'A quiet space for business travel or an evening for two.',
  },
  {
    id: 'suv',
    name: 'Luxury SUV',
    model: 'Cadillac Escalade',
    seats: 6,
    bags: 5,
    features: 'A raised cabin, three rows of seating and a flexible luggage area.',
    use: 'Extra space for family trips and airport transfers with luggage.',
  },
  {
    id: 'van',
    name: 'Executive Van',
    model: 'Mercedes-Benz Sprinter',
    seats: 12,
    bags: 10,
    features: 'A high roof, individual seats and a wide aisle for easy boarding.',
    use: 'Keep the whole party together for events and cruise departures.',
  },
] as const
export type Vehicle = (typeof fleet)[number]
export type VehicleId = Vehicle['id']

export const images = {
  sound: 'Black sedan overlooking the Seattle skyline at dusk',
  harbor: 'A ferry crossing Elliott Bay in front of the Seattle waterfront',
  drive: 'A sedan on a winding road along Puget Sound',
  hotel: 'An executive sedan waiting under a lit hotel canopy',
  office: 'Black sedan beside a glass office building in the morning light',
  hourly: 'Luxury SUV passing a concert hall at dusk',
  group: 'An executive van with its sliding door open outside a hotel',
  headlamp: 'A sedan headlight reflecting the warm hotel lights',
  stitch: 'A brushed metal speaker set into quilted leather and walnut trim',
  luggage: 'A leather bag and a suitcase in the rear of an SUV',
  'sedan-inside': 'Black leather rear seats with a folding armrest in the executive sedan',
  'suv-inside': 'Second-row captain seats with a third row behind in the luxury SUV',
  'van-inside': 'Aisle between rows of passenger seats in the executive van',
  airport: 'Black sedan waiting at the airport terminal curb',
  cabin: 'Sunlight on the leather rear seats of a private car',
  welcome: 'A chauffeur opening the rear passenger door',
  wedding: 'Ivory flowers tied to a wedding car with satin ribbon',
  cruise: 'A black SUV beside a cruise ship on the waterfront',
  sedan: 'Black executive sedan outside a hotel',
  suv: 'Black luxury SUV at a hotel entrance',
  van: 'Black high-roof passenger van at the curb',
}
export type PhotoId = keyof typeof images

export const questions = {
  luggage: [
    'Should I count carry-on bags too?',
    'Enter checked bags first. Open Additional luggage to add carry-ons, personal items and larger pieces such as a stroller or golf clubs.',
  ],
  vehicle: [
    'Which vehicle should I choose?',
    'A sedan is a good fit for one or two people with light luggage. For a family with several suitcases, start with an SUV. Enter your passenger and bag counts to see which vehicles fit.',
  ],
  flight: [
    'Which flight number should I enter for a connecting flight?',
    'For an airport pickup, use the flight number for the last leg of your trip. Choose Airport transfers to add it to your itinerary.',
  ],
  fare: [
    'How is the estimated fare calculated?',
    'Transfer fares include the first 15 miles each way. Longer routes add a mileage charge. Hourly rides use the number of hours you select. The estimate includes your vehicle, extras and any gratuity.',
  ],
  hourly: [
    'Can I make several stops along the way?',
    'You can add up to three stops per transfer. For a day of meetings or errands, choose an hourly ride. Include the time you’ll spend at each stop when choosing how many hours you need.',
  ],
  requests: [
    'Can I specify a hotel entrance for pickup?',
    'Yes. Enter the hotel name and address as your pickup location. In the notes, add the entrance or a landmark, such as the valet desk on Pine Street.',
  ],
  cruise: [
    'Should I choose Pier 66 or Pier 91?',
    'Check the terminal on your cruise itinerary. For Bell Street, choose Pier 66. For Smith Cove, choose Pier 91. If your documents only say Seattle, confirm the pier with your cruise line.',
  ],
} as const

type Service = {
  slug: string
  title: string
  photo: PhotoId
  intro: string
  detail: string
  uses: string[]
  vehicles: VehicleId[]
  faq: (keyof typeof questions)[]
}

export const services: Service[] = [
  {
    slug: 'airport-transfers',
    title: 'Airport transfers',
    photo: 'airport',
    intro: 'A private ride between the airport and your home, hotel or office.',
    detail:
      'Plan around your flight with a pickup point, a local departure time and space for every suitcase. Add the flight number and meeting details so they appear together on your itinerary.',
    uses: ['Early departures', 'Hotel arrivals', 'Connecting to a cruise'],
    vehicles: ['sedan', 'suv'],
    faq: ['flight', 'luggage'],
  },
  {
    slug: 'corporate-travel',
    title: 'Corporate travel',
    photo: 'office',
    intro: 'A quiet cabin between meetings, with room to prepare.',
    detail:
      'Set the first address and the time you need to leave. For a full agenda, choose hourly travel and include each building entrance in your notes.',
    uses: ['Client visits', 'Conference days', 'Executive transfers'],
    vehicles: ['sedan', 'van'],
    faq: ['hourly', 'requests'],
  },
  {
    slug: 'hourly-chauffeur',
    title: 'Hourly chauffeur',
    photo: 'hourly',
    intro: 'Set aside time for a day with more than one stop.',
    detail:
      'Choose a starting point and the number of hours you have in mind. Include time for the stops themselves, whether that means a long lunch or a brief appointment.',
    uses: ['Multiple meetings', 'Shopping trips', 'An evening out'],
    vehicles: ['sedan', 'suv'],
    faq: ['hourly', 'vehicle'],
  },
  {
    slug: 'weddings-events',
    title: 'Weddings & events',
    photo: 'wedding',
    intro: 'Bring the wedding party or your guests together on time.',
    detail:
      'Work back from the ceremony or curtain time to plan a comfortable departure. Add a specific venue entrance and allow room for flowers, garments or gifts.',
    uses: ['Ceremony arrivals', 'Receptions', 'Evening performances'],
    vehicles: ['sedan', 'van'],
    faq: ['requests', 'vehicle'],
  },
  {
    slug: 'cruise-transfers',
    title: 'Cruise transfers',
    photo: 'cruise',
    intro: 'From hotel or airport to the pier, with space for luggage.',
    detail:
      'Check the pier on your cruise documents before planning your route. Use the terminal name as your destination and count the bags you’ll take aboard.',
    uses: ['Embarkation', 'Pier pickups', 'Post-cruise stays'],
    vehicles: ['suv', 'van'],
    faq: ['cruise', 'luggage'],
  },
  {
    slug: 'group-transport',
    title: 'Private group transport',
    photo: 'group',
    intro: 'One meeting point and one shared ride for your group.',
    detail:
      'Count everyone in your party and agree on a pickup point that is easy to find. Compare the available cabin sizes with the number of bags you’ll bring.',
    uses: ['Team outings', 'Family gatherings', 'Group excursions'],
    vehicles: ['suv', 'van'],
    faq: ['vehicle', 'luggage'],
  },
]
export const airport = services[0].slug
export const inquiries = [
  'Planning a journey',
  'Vehicle questions',
  'Events and groups',
  'General inquiry',
]
