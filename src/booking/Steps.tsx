import { ArrowRight, Check } from 'lucide-react'
import { Field, useErrors } from '../components/Fields'
import { Photo } from '../components/Shared'
import { Capacity } from '../components/Fleet'
import { fleet } from '../data/content'
import { useAccount } from '../account/Account'
import { Link } from 'react-router-dom'
import { luggageText, capacityIssue } from './model'
import { useBooking } from './Booking'
import { travellerErrors } from './validation'
import { ContinueAction } from './ContinueAction'
import { fare, money } from './pricing'
type Next = { next: () => void; editing: boolean }

export function PickVehicle({ next, edit, editing }: Next & { edit: () => void }) {
  const { trip, change } = useBooking()
  const fits = fleet.find((v) => !capacityIssue(v, trip))
  const ordered = [...fleet].sort(
    (a, b) => Number(!!capacityIssue(a, trip)) - Number(!!capacityIssue(b, trip)),
  )
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (trip.vehicle) next()
      }}
    >
      <fieldset>
        <legend>
          For {trip.passengers} {+trip.passengers === 1 ? 'passenger' : 'passengers'} and{' '}
          {luggageText(trip)}. {!fits ? 'No single vehicle fits this party.' : null}
        </legend>
        {ordered.map((v) => {
          const issue = capacityIssue(v, trip)
          const estimate = fare(trip, v.id)
          return (
            <label className="option" key={v.id}>
              <input
                type="radio"
                name="vehicle"
                value={v.id}
                disabled={!!issue}
                checked={trip.vehicle === v.id}
                onChange={() => change({ vehicle: v.id })}
              />
              <Photo id={v.id} sizes="(max-width: 540px) 77vw, 160px" eager />
              <span>
                {v === fits && <span className="recommended">Recommended</span>}
                <strong>{v.name}</strong>
                <span>{v.model}</span>
                <Capacity vehicle={v} />
                <span className="amenities">{v.features}</span>
                {issue && <span className="error">Doesn’t fit. {issue}</span>}
              </span>
              {!issue && (
                <span className="option-price">
                  {estimate && <strong>{money(estimate.total)}</strong>}
                  <span>
                    {trip.vehicle === v.id ? (
                      <>
                        <Check aria-hidden /> Selected
                      </>
                    ) : (
                      'Select'
                    )}
                  </span>
                </span>
              )}
            </label>
          )
        })}
      </fieldset>
      {fits ? (
        <ContinueAction disabled={!trip.vehicle}>
          {editing ? 'Return to review' : 'Additional services'}
        </ContinueAction>
      ) : (
        <div role="alert">
          <p>No single vehicle fits this party. Adjust the passenger or bag count to try again.</p>
          <button type="button" className="btn" onClick={edit}>
            Edit journey
          </button>{' '}
          <Link to="/contact" state={{ group: true }} className="text-link">
            Plan a group trip <ArrowRight />
          </Link>
        </div>
      )}
    </form>
  )
}

export function Traveller({ next }: Next) {
  const { account } = useAccount()
  const { trip, change } = useBooking()
  const { errors, check, onInput, clear } = useErrors()
  function bind(name: 'first' | 'last' | 'email' | 'phone' | 'code' | 'company' | 'notes') {
    return {
      name,
      value: trip[name],
      set: (value: string) => change({ [name]: value }),
      errors,
      required: name !== 'notes' && name !== 'company',
    }
  }
  return (
    <form
      noValidate
      className="traveller"
      onInput={onInput}
      onSubmit={(event) => {
        event.preventDefault()
        if (check(travellerErrors(trip))) next()
      }}
    >
      <div className="sample">
        <p>Fields marked with an asterisk are required.</p>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            change(
              account?.profile ?? {
                first: 'Alex',
                last: 'Morgan',
                email: 'alex@example.com',
                code: '+1',
                phone: '206-555-0142',
                company: '',
              },
            )
            clear()
          }}
        >
          {account ? 'Use my details' : 'Use sample details'} <ArrowRight />
        </button>
      </div>
      <div className="pair">
        <Field {...bind('first')} label="First name" autoComplete="given-name" />
        <Field {...bind('last')} label="Last name" autoComplete="family-name" />
      </div>
      <Field {...bind('email')} label="Email" type="email" autoComplete="email" />
      <div className="phone-pair">
        <Field {...bind('code')} label="Country code" type="tel" autoComplete="tel-country-code" />
        <Field {...bind('phone')} label="Phone" type="tel" autoComplete="tel-national" />
      </div>
      <Field {...bind('company')} label="Company (optional)" autoComplete="organization" />
      <Field
        {...bind('notes')}
        label="Special instructions (optional)"
        placeholder="Anything else your chauffeur should know?"
        multiline
      />
      <ContinueAction>Review booking</ContinueAction>
    </form>
  )
}
