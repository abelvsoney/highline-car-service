import { useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { useBooking } from '../booking/Booking'
import { luggageText, modeName } from '../booking/model'
import { Link, useLocation } from 'react-router-dom'
import { Field, useErrors } from '../components/Fields'
import { CallHighline, Photo, usePage } from '../components/Shared'
import { contactErrors } from '../booking/validation'
import { inquiries } from '../data/content'

const empty = { name: '', email: '', phone: '', inquiry: '', message: '' }

export function Contact() {
  usePage(
    'Contact',
    'Ask Highline about chauffeur service, vehicle options or travel for an event.',
  )
  const { trip } = useBooking()
  const { state } = useLocation()
  const [details, setDetails] = useState(
    state?.group
      ? {
          ...empty,
          inquiry: 'Events and groups',
          message: [
            modeName(trip) +
              ' · ' +
              trip.passengers +
              (+trip.passengers === 1 ? ' passenger' : ' passengers') +
              ' · ' +
              luggageText(trip),
            ...[trip, ...trip.legs].map((l) =>
              [l.pickup, l.destination, l.date, l.time].filter(Boolean).join(' · '),
            ),
            trip.returnDate && 'Return ' + trip.returnDate + ' ' + trip.returnTime,
            trip.duration && trip.duration + ' hours',
            trip.itinerary,
          ]
            .filter(Boolean)
            .join('\n'),
        }
      : empty,
  )
  const [stage, setStage] = useState<'write' | 'review' | 'done'>('write')
  function show(next: typeof stage) {
    setStage(next)
    requestAnimationFrame(() =>
      document.getElementById(next === 'write' ? 'name' : 'result')?.focus(),
    )
  }
  const { errors, check, clear, onInput } = useErrors()
  function bind(name: keyof typeof empty) {
    return {
      name,
      value: details[name],
      set: (value: string) => {
        setDetails({ ...details, [name]: value })
        if (errors[name]) clear(name)
      },
      errors,
      required: name !== 'phone',
    }
  }
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const issues = contactErrors(details, true)
    if (!details.name.trim()) issues.name = 'Enter your name.'
    if (!details.inquiry) issues.inquiry = 'Choose an inquiry type.'
    if (!details.message.trim()) issues.message = 'Write a short message.'
    if (check(issues)) show('review')
  }
  return (
    <div className="wrap section split contact">
      <div>
        <p className="kicker">Contact Highline</p>
        <h1>How can we help?</h1>
        <p>Ask about a pickup, the size of a vehicle or travel for a group.</p>
        <CallHighline />
        <Link className="text-link" to="/reservation">
          Plan a ride <ArrowRight />
        </Link>
        <Photo id="hotel" />
      </div>
      {stage === 'review' ? (
        <div className="warm result inquiry" tabIndex={-1} id="result">
          <h2>Review your inquiry</h2>
          <p>
            <strong>{details.inquiry}</strong>
          </p>
          <p>
            {details.name}
            <br />
            {details.email}
            {details.phone && (
              <>
                <br />
                {details.phone}
              </>
            )}
          </p>
          <p className="message">{details.message}</p>
          <div className="actions">
            <button
              className="btn"
              onClick={() => {
                setDetails(empty)
                show('done')
              }}
            >
              Submit inquiry
            </button>
            <button className="text-link" onClick={() => show('write')}>
              Edit inquiry
            </button>
          </div>
        </div>
      ) : stage === 'done' ? (
        <div className="warm result" tabIndex={-1} id="result">
          <Check />
          <h2>Thank you for reaching out.</h2>
          <button className="btn" onClick={() => show('write')}>
            New inquiry
          </button>
        </div>
      ) : (
        <form noValidate autoComplete="off" onInput={onInput} onSubmit={submit}>
          <Field {...bind('name')} label="Name" autoComplete="name" />
          <Field {...bind('email')} label="Email" type="email" autoComplete="email" />
          <Field {...bind('phone')} label="Phone (optional)" type="tel" autoComplete="tel" />
          <Field
            {...bind('inquiry')}
            label="Inquiry type"
            placeholder="Choose a topic"
            options={inquiries.map((label) => ({ value: label, label }))}
          />
          <Field {...bind('message')} label="Message" multiline />
          <button className="btn">
            Review inquiry <ArrowRight />
          </button>
        </form>
      )}
    </div>
  )
}
