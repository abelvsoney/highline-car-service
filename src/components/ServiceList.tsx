import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { services } from '../data/content'
import { Photo } from './Shared'

export function ServiceList({ home = false }: { home?: boolean }) {
  const [first, ...rest] = services
  const Heading = home ? 'h3' : 'h2'
  return (
    <div className="wrap service-list">
      {home && (
        <>
          <p className="kicker">Our services</p>
          <h2>What brings you here?</h2>
        </>
      )}
      <div className="split">
        <Link className="feature" to={'/services/' + first.slug}>
          <Photo id={first.photo} eager={!home} />
          <div>
            <Heading>{first.title}</Heading>
            <ArrowUpRight />
          </div>
          <p>{first.intro}</p>
        </Link>
        <div className="rows">
          {rest.map((service) => (
            <Link key={service.slug} to={'/services/' + service.slug}>
              <Photo
                id={service.photo}
                sizes={home ? '110px' : '(max-width: 480px) 92vw, 110px'}
                decorative
              />
              <div>
                <Heading>{service.title}</Heading>
                {!home && <p>{service.intro}</p>}
              </div>
              <ArrowUpRight />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
