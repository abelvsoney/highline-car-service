import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { RouteExplorer } from './Areas'
import { Journey } from '../booking/Journey'
import { Fleet } from '../components/Fleet'
import { ServiceList } from '../components/ServiceList'
import { Closing, FAQ, Photo, usePage } from '../components/Shared'

const baseUrl = import.meta.env.BASE_URL

const steps = [
  [
    'Plan your journey',
    'Set a pickup time and route. Add a return ride or reserve a chauffeur by the hour.',
  ],
  [
    'Choose a vehicle',
    'Compare fares and luggage space, then add extras such as a child seat or a stop.',
  ],
  [
    'Review and check out',
    'Review your itinerary, passenger details and itemized fare in one place.',
  ],
]

export function Home() {
  usePage(
    'Private chauffeur services',
    'Plan a private ride with Highline. Explore airport transfers, hourly service and a choice of executive sedans, SUVs and vans.',
  )
  return (
    <>
      <section className="dark">
        <div className="wrap hero">
          <div className="hero-copy">
            <p className="kicker">Premium Car Service</p>
            <h1>
              Every journey,
              <br />
              elevated.
            </h1>
            <p>Experience a more considered way to travel.</p>
            <div className="actions">
              <Link to="/reservation" className="btn gold">
                Reserve a Ride
              </Link>
              <Link to="/fleet" className="text-link">
                Explore Our Fleet <ArrowRight />
              </Link>
            </div>
          </div>
          <div className="signature">
            <img
              src={baseUrl + 'emblem-540.webp'}
              srcSet={`${baseUrl}emblem-192.webp 192w, ${baseUrl}emblem-300.webp 300w, ${baseUrl}emblem-540.webp 540w, ${baseUrl}emblem.webp 1251w`}
              sizes="(max-width: 760px) 134px, (max-width: 900px) 33vw, min(37vw, 512px)"
              alt=""
              width="1251"
              height="563"
              fetchPriority="high"
            />
          </div>
        </div>
      </section>
      <section className="warm">
        <div className="wrap">
          <Journey />
        </div>
      </section>
      <section className="wrap section split story">
        <Photo id="welcome" />
        <div>
          <p className="kicker">The Highline experience</p>
          <h2>It starts at the door.</h2>
          <p>
            The right entrance. Room for the last suitcase. A quiet seat after a long flight. These
            are the details that make a private ride feel personal.
          </p>
          <Link to="/about" className="text-link">
            About Highline <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="section warm">
        <ServiceList home />
      </section>
      <Fleet home />
      <section className="dark">
        <div className="wrap section">
          <p className="kicker">How it works</p>
          <h2>From pickup to checkout</h2>
          <ol className="steps">
            {steps.map(([title, body], i) => (
              <li key={title}>
                <span>0{i + 1}</span>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="warm">
        <div className="panorama">
          <Photo id="sound" />
        </div>
        <RouteExplorer />
      </section>
      <FAQ />
      <Closing />
    </>
  )
}
