import { useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ChevronRight,
  ChevronLeft,
  Users,
  BriefcaseBusiness,
  Armchair,
  CarFront,
  Clock3,
  Route,
  ArrowUpRight,
} from 'lucide-react'
import { fleet, type Vehicle, type VehicleId, type PhotoId } from '../data/content'
import { useBooking } from '../booking/Booking'
import { capacityIssue } from '../booking/model'
import { rates, money } from '../booking/pricing'
import { Photo, usePage } from '../components/Shared'
import { Missing } from './Explore'

const amenities = {
  sedan: ['Leather upholstery', 'Rear climate controls', 'Folding armrest'],
  suv: ['Raised seating', 'Three rows', 'Flexible luggage area'],
  van: ['High roof', 'Individual seats', 'Wide aisle'],
}
function Gallery({ vehicle }: { vehicle: Vehicle }) {
  const { state } = useLocation()
  const [inside, show] = useState(state?.inside === true)
  const views: PhotoId[] = [vehicle.id, `${vehicle.id}-inside`]
  return (
    <div className="gallery" role="group" aria-label={vehicle.name + ' photos'}>
      <Photo key={String(inside)} id={views[Number(inside)]} eager />
      <div className="gallery-tools">
        <button aria-label="Previous photo" onClick={() => show(!inside)}>
          <ChevronLeft />
        </button>
        {views.map((id, i) => (
          <button
            key={id}
            aria-label={i ? 'Interior' : 'Exterior'}
            aria-pressed={inside === !!i}
            onClick={() => show(!!i)}
          >
            <Photo id={id} small />
            {i ? 'Interior' : 'Exterior'}
          </button>
        ))}
        <button aria-label="Next photo" onClick={() => show(!inside)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}

function SelectVehicle({ vehicle }: { vehicle: Vehicle }) {
  const { trip, change } = useBooking()
  const issue = capacityIssue(vehicle, trip)
  if (issue)
    return (
      <div>
        <p className="small">{issue}</p>
        <Link className="text-link" to="/reservation">
          Edit journey <ArrowRight />
        </Link>
      </div>
    )
  return (
    <Link to="/reservation" className="btn" onClick={() => change({ vehicle: vehicle.id })}>
      Select {vehicle.name}
      <ArrowRight />
    </Link>
  )
}

export function VehicleDetail() {
  const { id } = useParams()
  const vehicle = fleet.find((v) => v.id === id)
  usePage(vehicle?.name ?? 'Vehicle', vehicle?.use ?? 'Explore the Highline fleet.')
  if (!vehicle) return <Missing />
  const rate = rates[vehicle.id]
  return (
    <article className="wrap section vehicle-view">
      <Link to="/fleet" className="text-link">
        <ArrowLeft /> All vehicles
      </Link>
      <div className="split">
        <Gallery vehicle={vehicle} key={vehicle.id} />
        <div>
          <p className="kicker">{vehicle.model}</p>
          <h1>{vehicle.name}</h1>
          <p>{vehicle.use}</p>
          <ul className="equipment">
            <li>
              <Users />
              Up to {vehicle.seats} passengers
            </li>
            <li>
              <BriefcaseBusiness />
              {vehicle.bags} luggage spaces
            </li>
            {amenities[vehicle.id].map((item) => (
              <li key={item}>
                <Check />
                {item}
              </li>
            ))}
          </ul>
          <div className="vehicle-price">
            <strong>From {money(rate.base)}</strong> for {rate.included} miles
            <p className="small">
              {money(rate.mile)} per additional mile · {money(rate.hour)} hourly
            </p>
          </div>
          <SelectVehicle vehicle={vehicle} />
          <Link className="text-link photo-link" to="/fleet/compare">
            Compare vehicles <ArrowRight />
          </Link>
        </div>
      </div>
      <p className="small">Fares are in USD. Allow one luggage space per standard suitcase.</p>
    </article>
  )
}

const specs = [
  { label: 'Passengers', Icon: Users, value: (v: Vehicle) => 'Up to ' + v.seats },
  { label: 'Luggage spaces', Icon: BriefcaseBusiness, value: (v: Vehicle) => 'Up to ' + v.bags },
  { label: 'Additional mile', Icon: Route, value: (v: Vehicle) => money(rates[v.id].mile) },
  { label: 'Hourly rate', Icon: Clock3, value: (v: Vehicle) => money(rates[v.id].hour) },
  {
    label: 'Cabin features',
    Icon: Armchair,
    value: (v: Vehicle) => (
      <ul>
        {amenities[v.id].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    ),
  },
]

export function ComparisonPage() {
  const { trip, change } = useBooking()
  usePage(
    'Compare vehicles',
    'Compare cabin features, luggage capacity and transfer rates across the Highline fleet.',
  )
  const [hidden, hide] = useState<VehicleId | null>(null)
  const [inside, showInside] = useState(false)
  const chosen = fleet.filter((v) => v.id !== hidden)
  return (
    <section className="wrap compare">
      <div className="compare-intro">
        <div>
          <p className="kicker">The fleet</p>
          <h1>Compare vehicles</h1>
        </div>
        <div className="view-switch" role="group" aria-label="Vehicle photos">
          <button aria-pressed={!inside} onClick={() => showInside(false)}>
            <CarFront />
            Exterior
          </button>
          <button aria-pressed={inside} onClick={() => showInside(true)}>
            <Armchair />
            Interior
          </button>
        </div>
      </div>
      <div className="vehicle-matrix">
        <div className="class-options" role="group" aria-label="Choose two or three classes">
          <p>Vehicle classes</p>
          {fleet.map((v) => (
            <button
              key={v.id}
              aria-label={v.name}
              aria-pressed={hidden !== v.id}
              disabled={!!hidden && hidden !== v.id}
              onClick={() => hide(hidden === v.id ? null : v.id)}
            >
              <span className="class-check">{hidden !== v.id && <Check />}</span>
              <span className="full-name">{v.name}</span>
              <span className="short-name">{v.name.split(' ').at(-1)}</span>
            </button>
          ))}
        </div>
        <table>
          <caption className="visually-hidden">
            Vehicle classes, passenger and luggage limits, prices in US dollars and amenities
          </caption>
          <thead>
            <tr className="compare-images">
              <td className="legend-space" aria-hidden="true" />
              {chosen.map((v) => (
                <td key={v.id}>
                  <Link
                    to={'/fleet/' + v.id}
                    aria-label={'View ' + v.name + ' gallery'}
                    state={{ inside }}
                  >
                    <Photo
                      key={String(inside)}
                      id={inside ? `${v.id}-inside` : v.id}
                      sizes={
                        hidden
                          ? '(max-width: 1000px) 45vw, 480px'
                          : '(max-width: 1000px) 30vw, 320px'
                      }
                      eager
                    />
                  </Link>
                </td>
              ))}
            </tr>
            <tr className="compare-names">
              <td className="legend-space">
                <Link className="text-link" to="/fleet">
                  <ArrowLeft /> All vehicles
                </Link>
              </td>
              {chosen.map((v) => (
                <th scope="col" key={v.id}>
                  <Link to={'/fleet/' + v.id} state={{ inside }}>
                    <span>
                      {v.name} <ArrowUpRight />
                    </span>
                    <small>{v.model}</small>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="base-rate">
              <th scope="row">
                <span>
                  Transfer fare <small>First {rates.sedan.included} miles</small>
                </span>
              </th>
              {chosen.map((v) => (
                <td key={v.id}>{money(rates[v.id].base).replace(/\.00$/, '')}</td>
              ))}
            </tr>
            {specs.map(({ label, Icon, value }) => (
              <tr key={label}>
                <th scope="row">
                  <span>
                    <Icon />
                    {label}
                  </span>
                </th>
                {chosen.map((v) => (
                  <td key={v.id}>{value(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="legend-space">
                <span>Your selection</span>
              </td>
              {chosen.map((v) => (
                <td key={v.id}>
                  {capacityIssue(v, trip) ? (
                    <Link to="/reservation" className="fit-link">
                      Too small for this trip <strong>Edit trip</strong>
                    </Link>
                  ) : (
                    <Link
                      className="btn"
                      to="/reservation"
                      aria-label={'Select ' + v.name}
                      onClick={() => change({ vehicle: v.id })}
                    >
                      Select <ArrowRight />
                    </Link>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="compare-note">
        <p className="small">
          Fares are in USD and exclude extras and gratuity. One luggage space fits a standard
          suitcase.
        </p>
        <Link to="/rates" className="text-link">
          Estimate your fare <ArrowRight />
        </Link>
      </div>
    </section>
  )
}
