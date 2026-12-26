import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { fleet, questions, services } from '../data/content'
import { useBooking } from '../booking/Booking'
import { Fleet } from '../components/Fleet'
import { ServiceList } from '../components/ServiceList'
import { Closing, FAQ, Intro, Photo, usePage } from '../components/Shared'

export function Services() {
  usePage(
    'Services',
    'Explore six private transportation options for business, airports, cruises, events, groups and hourly travel.',
  )
  return (
    <>
      <Intro eyebrow="Our services" title="A ride for every occasion." />
      <ServiceList />
      <FAQ />
      <Closing />
    </>
  )
}

export function ServiceDetail() {
  const { slug } = useParams()
  const service = services.find((s) => s.slug === slug)
  const { change } = useBooking()
  usePage(service?.title ?? 'Page not found', service?.intro ?? 'Return to the Highline home page.')
  if (!service) return <MissingContent />
  return (
    <>
      <div className="wrap detail split story">
        <div>
          <Link className="text-link" to="/services">
            <ArrowLeft /> All services
          </Link>
          <h1>{service.title}</h1>
          <p>{service.intro}</p>
          <p>{service.detail}</p>
          <Link
            to="/reservation"
            className="btn"
            onClick={() =>
              change({
                service: service.slug,
                ...(slug === 'hourly-chauffeur' ? { mode: 'hourly' } : {}),
              })
            }
          >
            Reserve this service <ArrowRight />
          </Link>
        </div>
        <Photo id={service.photo} eager />
      </div>
      <div className="warm">
        <div className="wrap split suggestions">
          <section>
            <h2>Ideal for</h2>
            <ul>
              {service.uses.map((use) => (
                <li key={use}>{use}</li>
              ))}
            </ul>
          </section>
          <section>
            <h2>Recommended vehicles</h2>
            <p>
              {fleet
                .filter((v) => service.vehicles.includes(v.id))
                .map((v) => v.name)
                .join(' or ')}
            </p>
            <Link to="/fleet/compare" className="text-link">
              Compare vehicles <ArrowRight />
            </Link>
          </section>
        </div>
      </div>
      {(slug === 'airport-transfers' || slug === 'cruise-transfers') && (
        <PickupGuide cruise={slug === 'cruise-transfers'} />
      )}
      <FAQ items={service.faq.map((key) => questions[key])} />
      <Closing />
    </>
  )
}

export function Vehicles() {
  usePage(
    'Fleet',
    'Compare sedans, SUVs and vans by passenger space, cabin features and luggage capacity.',
  )
  return (
    <>
      <Intro eyebrow="The fleet" title="Space to settle in." />
      <Fleet />
      <FAQ items={[questions.vehicle, questions.luggage]} />
      <Closing />
    </>
  )
}

export function About() {
  usePage(
    'About',
    'Discover Highline’s approach to comfort, discretion and personal chauffeur service.',
  )
  return (
    <>
      <div className="wrap section split story">
        <div>
          <p className="kicker">About Highline</p>
          <h1>Time to yourself.</h1>
          <p>
            Some journeys call for conversation. Others are a chance to finish a thought, rehearse a
            presentation or simply look out the window.
          </p>
          <p>
            Highline’s approach to private travel starts with that choice. A well-planned pickup and
            a comfortable cabin leave you free to decide how to spend the ride.
          </p>
        </div>
        <Photo id="cabin" eager />
      </div>
      <section className="warm section">
        <div className="wrap split story">
          <Photo id="welcome" />
          <div>
            <p className="kicker">Our approach</p>
            <h2>A little forethought</h2>
            <p>
              A building may have three entrances. A pair of skis can take up more space than two
              suitcases. A guest may prefer a quiet ride.
            </p>
            <p>
              Our planner leaves room for those details, from the first address to a personal note
              for the chauffeur.
            </p>
            <Link className="text-link" to="/services">
              Explore services <ArrowRight />
            </Link>
          </div>
        </div>
      </section>
      <Closing />
    </>
  )
}

export function Missing() {
  usePage('Page not found', 'Return to the Highline home page.')
  return <MissingContent />
}

function MissingContent() {
  return (
    <Intro eyebrow="404" title="We couldn’t find this page.">
      <Link className="btn" to="/">
        Return home <ArrowRight />
      </Link>
    </Intro>
  )
}

function PickupGuide({ cruise }: { cruise: boolean }) {
  const tips = cruise
    ? [
        [
          'Check your pier',
          'Use the terminal on your cruise documents. Bell Street is Pier 66 and Smith Cove is Pier 91.',
        ],
        [
          'Allow time ashore',
          'Choose a pickup after disembarkation, baggage collection and any arrival checks.',
        ],
        [
          'Share the meeting point',
          'Add the ship name and a signed passenger pickup area or entrance to your notes.',
        ],
      ]
    : [
        [
          'Select your airport',
          'Choose the arrival airport and add the flight number for the final leg of your journey.',
        ],
        [
          'Plan in local time',
          'Choose a Pacific pickup time with room for baggage collection and any arrival checks.',
        ],
        [
          'Arrange the handoff',
          'For an arrival, choose meet & greet in Extras or note your preferred pickup point. Follow terminal signs on the day.',
        ],
      ]
  return (
    <section className="dark">
      <div className="wrap section">
        <p className="kicker">Pickup guide</p>
        <h2>{cruise ? 'From ship to shore' : 'After you land'}</h2>
        <ol className="steps">
          {tips.map(([title, body], i) => (
            <li key={title}>
              <span>0{i + 1}</span>
              <h3>{title}</h3>
              <p>{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
