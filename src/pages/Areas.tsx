import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowLeftRight, Plane, Clock3, Route } from 'lucide-react'
import { useBooking } from '../booking/Booking'
import { initialTrip } from '../booking/model'
import { fare, money } from '../booking/pricing'
import { locations, routeEstimate } from '../data/locations'
import { airport } from '../data/content'
import { Closing, Photo, usePage } from '../components/Shared'

const points = [
  { id: 'downtown', name: 'Downtown Seattle', x: 43, y: 38 },
  { id: 'pier91', name: 'Pier 91', x: 29, y: 12 },
  { id: 'pier66', name: 'Pier 66', x: 26, y: 27 },
  { id: 'bellevue', name: 'Bellevue', x: 73, y: 36 },
  { id: 'redmond', name: 'Redmond', x: 79, y: 13 },
  { id: 'tacoma', name: 'Tacoma', x: 26, y: 88 },
]
const sea = locations.find((p) => p.id === 'sea')!.name

function RouteMap({
  selected,
  choose,
  back,
}: {
  back: boolean
  selected: (typeof points)[number]
  choose: (p: (typeof points)[number]) => void
}) {
  // Reverse the same curve so the line always travels from pickup to destination.
  const terminal = { x: 235, y: 280 }
  const stop = { x: selected.x * 5, y: selected.y * 4 }
  const [from, to] = back ? [stop, terminal] : [terminal, stop]
  return (
    <div className="route-map dark" role="group" aria-label="Select a destination near Seattle">
      <svg viewBox="0 0 500 400" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern
            id="streets"
            width="34"
            height="28"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-20)"
          >
            <path d="M0 0H34V28H0Z" fill="none" stroke="#ffffff12" />
          </pattern>
        </defs>
        <rect width="500" height="400" fill="url(#streets)" />
        <g fill="#000f3b" stroke="#586886" strokeWidth=".8">
          <path d="M0 0H118L137 46 121 74 168 129 193 160 160 182 155 221 125 255 144 276 110 322 62 343 59 400H0Z" />
          <path d="M282 -10Q252 64 282 94L271 152 297 187 281 219 290 237 310 208 312 151 300 111 309 60 297 -10Z" />
          <path d="M27 128L87 171 65 202 79 217 62 267 36 275 44 216 12 181Z" fill="#172f52" />
        </g>
        <g fill="none" stroke="#78879f" strokeWidth="1" opacity=".7">
          <path d="M176 0L207 87 215 152 217 200 235 280 212 321 130 352 93 400M207 87H345L395 52 448 0M215 152L365 144 393 234 235 280M365 144L345 87 337 0M195 400L212 321 303 310 393 234 500 242" />
        </g>
        <g key={selected.id + back} fill="none" stroke="var(--gold)">
          <path
            d={`M${from.x} ${from.y} Q${stop.x} 259 ${to.x} ${to.y}`}
            strokeWidth="2.5"
            pathLength="1"
            className="trace"
          />
          <circle className="arrival-ring" cx={to.x} cy={to.y} r="20" opacity="0" />
        </g>
      </svg>
      <span className="map-sea">
        <Plane /> SeaTac
      </span>
      <span className="sound">Puget Sound</span>
      {points.map((p) => (
        <button
          key={p.id}
          aria-pressed={p === selected}
          style={{ left: p.x + '%', top: p.y + '%' }}
          id={'map-' + p.id}
          className={
            p.x > 60 ? 'east' : p.id.startsWith('pier') ? 'pier' : p.id === 'downtown' ? 'city' : ''
          }
          onClick={() => choose(p)}
        >
          <span>{p.name}</span>
        </button>
      ))}
      <small>Map not to scale</small>
    </div>
  )
}

export function RouteExplorer({ page = false }: { page?: boolean }) {
  const [point, choose] = useState(points[0])
  const [back, reverse] = useState(false)
  const { startTrip } = useBooking()
  const stop = locations.find((p) => p.id === point.id)!.name
  const pickup = back ? stop : sea,
    destination = back ? sea : stop
  const { miles, minutes } = routeEstimate(pickup, destination)
  const estimate = fare({ ...initialTrip, pickup, destination }, 'sedan')!
  const Title = page ? 'h1' : 'h2'
  return (
    <section className="wrap section explorer">
      <p className="kicker">Service areas</p>
      <Title>Seattle &amp; beyond</Title>
      <div className="split">
        <RouteMap selected={point} choose={choose} back={back} />
        <div className="map-copy">
          <p className="small">Select a stop on the map to explore a popular route.</p>
          <div className="endpoints" aria-live="polite">
            <div key={point.id + back}>
              <span>{back ? point.name : 'SeaTac Airport'}</span>
              <span>{back ? 'SeaTac Airport' : point.name}</span>
            </div>
            <button
              className="flip"
              aria-pressed={back}
              aria-label="Reverse route"
              onClick={() => reverse(!back)}
            >
              <ArrowLeftRight />
            </button>
          </div>
          <div className="route-stats" aria-live="polite">
            <span>
              <Route />
              {miles} mi
            </span>
            <span>
              <Clock3 />
              {minutes} min
            </span>
            <strong key={point.id}>From {money(estimate.total)}</strong>
          </div>
          <p className="small">Estimated one-way sedan fare in USD, before extras.</p>
          <div className="actions">
            <Link
              className="btn"
              to="/reservation"
              onClick={() => startTrip({ pickup, destination, service: airport })}
            >
              Plan this ride <ArrowRight />
            </Link>
            <Link className="text-link" to="/rates" state={{ route: point.id, back }}>
              Compare fares <ArrowRight />
            </Link>
          </div>
          {!page && (
            <Link className="text-link" to="/service-areas">
              All popular routes <ArrowRight />
            </Link>
          )}
        </div>
      </div>
      {page && (
        <div className="route-list">
          <Photo id="harbor" />
          <div>
            <h2>Popular routes</h2>
            {points.map((p) => (
              <button
                key={p.id}
                aria-pressed={p === point}
                onClick={() => {
                  choose(p)
                  document.getElementById('map-' + p.id)?.focus({ preventScroll: true })
                  document.querySelector('.route-map')?.scrollIntoView({ block: 'start' })
                }}
              >
                <span>
                  {back ? p.name : 'SeaTac'} <ArrowRight /> {back ? 'SeaTac' : p.name}
                </span>
                <span>
                  {routeEstimate(sea, locations.find((l) => l.id === p.id)!.name).minutes} min{' '}
                  <ArrowRight />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
export function Areas() {
  usePage(
    'Service areas',
    'Explore popular Seattle routes, estimated travel times and transfer fares.',
  )
  return (
    <>
      <RouteExplorer page />
      <div className="warm">
        <div className="wrap suggestions split">
          {[
            ['airport-transfers', 'After landing', 'Airport pickup guide'],
            ['cruise-transfers', 'At the pier', 'Cruise pickup guide'],
          ].map(([slug, title, label]) => (
            <section key={slug}>
              <h2>{title}</h2>
              <Link className="text-link" to={'/services/' + slug}>
                {label}
                <ArrowRight />
              </Link>
            </section>
          ))}
        </div>
      </div>
      <Closing />
    </>
  )
}
