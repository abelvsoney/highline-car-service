import { useRef, useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, ArrowRight } from 'lucide-react'
import { BrandMark, CallHighline } from './Shared'
import { fleet, services } from '../data/content'

const groups = [
  {
    name: 'Services',
    path: '/services',
    links: services.map((s) => [s.title, '/services/' + s.slug]),
  },
  {
    name: 'Fleet',
    path: '/fleet',
    links: [
      ...fleet.map((v) => [v.name, '/fleet/' + v.id]),
      ['Compare vehicles', '/fleet/compare'],
    ],
  },
]
const pages = [
  ['Service areas', '/service-areas'],
  ['Rates', '/rates'],
  ['About', '/about'],
  ['Contact', '/contact'],
]
export function Links({ mobile = false }: { mobile?: boolean }) {
  const location = useLocation()
  return <Navigation key={location.key} mobile={mobile} />
}
function Navigation({ mobile }: { mobile: boolean }) {
  const [expanded, choose] = useState('')
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!expanded) return
    const close = (e: Event) => {
      if (!active.current?.parentElement?.contains(e.target as Node)) choose('')
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
    }
  }, [expanded])
  return (
    <>
      {groups.map(({ name, path, links }) => {
        const open = expanded === name
        const id = (mobile ? 'drawer-' : 'nav-') + name
        return (
          <div
            key={name}
            className="nav-group"
            onKeyDown={(e) => {
              if (open && e.key === 'Escape') {
                e.preventDefault()
                active.current?.focus()
                choose('')
              }
            }}
          >
            <NavLink to={path}>{name}</NavLink>
            <button
              aria-label={name + ' menu'}
              aria-expanded={open}
              aria-controls={id}
              ref={open ? active : null}
              onClick={() => choose(open ? '' : name)}
            >
              <ChevronDown />
            </button>
            <div className="drop" id={id} hidden={!open}>
              <Link to={path}>
                {name === 'Fleet' ? 'Explore the fleet' : 'All services'}
                <ArrowRight />
              </Link>
              {links.map(([title, url]) => (
                <Link key={url} to={url}>
                  {title}
                </Link>
              ))}
            </div>
          </div>
        )
      })}
      {pages.map(([title, path]) => (
        <NavLink key={title} to={path}>
          {title}
        </NavLink>
      ))}
    </>
  )
}

export function Footer() {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-brand">
          <div className="footer-logo">
            <Link to="/" aria-label="Highline home">
              <BrandMark />
            </Link>
          </div>
          <Link className="text-link" to="/reservation">
            Reserve a Ride <ArrowRight />
          </Link>
          <CallHighline />
        </div>
        {groups.map(({ name, path, links }) => (
          <nav key={path} aria-label={'Footer ' + name}>
            <Link to={path}>{name}</Link>
            {links.map(([title, url]) => (
              <Link key={url} to={url}>
                {title}
              </Link>
            ))}
          </nav>
        ))}
        <nav aria-label="Footer planning">
          <strong>Plan a ride</strong>
          <Link to="/reservation">Book now</Link>
          {pages.map(([title, path]) => (
            <Link key={path} to={path}>
              {title}
            </Link>
          ))}
        </nav>
        <p className="small">© {new Date().getFullYear()} Highline Luxury Car Service</p>
      </div>
    </footer>
  )
}
