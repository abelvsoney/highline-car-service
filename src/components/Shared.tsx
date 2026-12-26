import { ArrowRight, Phone, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { images, questions, reservationsPhone, type PhotoId } from '../data/content'

const baseUrl = import.meta.env.BASE_URL

export function BrandMark({ header = false }: { header?: boolean }) {
  return (
    <picture>
      {header && (
        <source
          media="(max-width: 580px)"
          srcSet={`${baseUrl}emblem-192.webp 2x, ${baseUrl}emblem-300.webp 3x`}
          width="192"
          height="86"
        />
      )}
      <img
        src={baseUrl + 'highline-320.webp'}
        srcSet={`${baseUrl}highline-320.webp 320w, ${baseUrl}highline-576.webp 576w, ${baseUrl}highline.webp 900w`}
        sizes={header ? '(min-width: 1281px) 284px, 256px' : '240px'}
        alt="Highline Luxury Car Service"
        width="900"
        height="193"
        loading={header ? 'eager' : 'lazy'}
      />
    </picture>
  )
}

export function CallHighline() {
  return (
    <a
      className="call-highline"
      href={'tel:+1' + reservationsPhone.replace(/\D/g, '')}
      aria-label={'Call Highline at ' + reservationsPhone}
    >
      <Phone aria-hidden />
      <span>{reservationsPhone}</span>
    </a>
  )
}

export function usePage(title: string, description: string) {
  useEffect(() => {
    document.title = title + ' | Highline Luxury Car Service'
    document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  }, [title, description])
}

export function Photo({
  id,
  eager = false,
  small = false,
  sizes,
  decorative = false,
}: {
  id: PhotoId
  eager?: boolean
  small?: boolean
  sizes?: string
  decorative?: boolean
}) {
  const base = baseUrl + 'images/' + id
  const panorama = id === 'sound' || id === 'drive'
  const widths =
    panorama || id === 'harbor'
      ? [396, 756, 1536]
      : id === 'stitch' || id === 'headlamp'
        ? [396, 756]
        : [396, 756, 1260]
  const height = id === 'headlamp' ? 945 : id === 'sound' ? 315 : 504
  return (
    <img
      className="photo"
      src={base + '-756.webp'}
      srcSet={widths.map((width) => `${base}-${width}.webp ${width}w`).join(', ')}
      sizes={
        sizes ??
        (panorama
          ? '100vw'
          : small
            ? '140px'
            : '(max-width: 760px) 92vw, (max-width: 1440px) 48vw, 680px')
      }
      width="756"
      height={height}
      alt={decorative ? '' : images[id]}
      loading={eager ? 'eager' : 'lazy'}
    />
  )
}

export function Intro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="intro wrap">
      <p className="kicker">{eyebrow}</p>
      <h1>{title}</h1>
      {children}
    </div>
  )
}

export function FAQ({
  items = Object.values(questions),
}: {
  items?: readonly (readonly [string, string])[]
}) {
  return (
    <section className="wrap section split faq">
      <div>
        <p className="kicker">Before you travel</p>
        <h2>Common questions</h2>
        <Link to="/contact" className="text-link">
          Contact Highline <ArrowRight />
        </Link>
      </div>
      <div>
        {items.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus aria-hidden />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Closing() {
  return (
    <section className="dark">
      <div className="wrap closing">
        <h2>Arrive with confidence.</h2>
        <Link className="btn gold" to="/reservation">
          Reserve a Ride
        </Link>
      </div>
    </section>
  )
}
