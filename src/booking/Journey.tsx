import { useState } from 'react'
import { ArrowLeftRight, ArrowRight, Clock3, Globe2, Route, Plane, Ship, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { fleet, services } from '../data/content'
import { locations } from '../data/locations'
import { Field, useErrors } from '../components/Fields'
import { useBooking } from './Booking'
import { journeyErrors, today } from './validation'
import {
  capacityIssue,
  detectService,
  hourly,
  standard,
  terminalType,
  terminalEnd,
  type Trip,
} from './model'
import { ContinueAction } from './ContinueAction'
import { LocationInput } from './LocationInput'

import { ExtraLegs, Luggage } from './TripOptions'
const modes = [
  ['one-way', 'One-way', ArrowRight],
  ['round-trip', 'Round trip', ArrowLeftRight],
  ['hourly', 'Hourly', Clock3],
  ['multi-city', 'Multi-city', Route],
] as const
const options = [
  { value: standard, label: 'Private transfer' },
  ...services.map((s) => ({ value: s.slug, label: s.title })),
]

export function Journey({ next, editing }: { next?: () => void; editing?: boolean }) {
  const { trip, change } = useBooking()
  const { errors, check, clear, onInput } = useErrors()
  const navigate = useNavigate()
  const quick = !next
  const byHour = trip.mode === 'hourly'
  const round = trip.mode === 'round-trip'
  const [expanded, setExpanded] = useState(false)
  const type = terminalType(trip)
  const end = terminalEnd(trip)
  function bind(
    name: Exclude<
      keyof Trip,
      | 'manualService'
      | 'legs'
      | 'oversized'
      | 'mode'
      | 'vehicle'
      | 'greet'
      | 'seats'
      | 'stops'
      | 'returnStops'
      | 'gratuity'
    >,
  ) {
    return {
      name,
      errors,
      value: trip[name],
      set: (value: string) => {
        change({ [name]: value })
        if (errors[name]) clear(name)
      },
      required: true,
    }
  }
  function swap() {
    change({ pickup: trip.destination, destination: trip.pickup })
    clear()
  }
  function location(name: 'pickup' | 'destination') {
    if (!quick && type && name === end)
      return (
        <Field
          {...bind(name)}
          label={type + (name === 'pickup' ? ' pickup' : ' drop-off')}
          set={(v) => {
            if (v === 'other') change({ service: standard, manualService: false, [name]: '' })
            else change({ [name]: v })
            clear(name)
          }}
          options={locations
            .filter((p) => p.category === type)
            .map((p) => ({
              label: p.id === 'sea' ? 'Seattle-Tacoma (SEA)' : p.name,
              value: p.name,
            }))
            .concat({ label: 'Use a different address', value: 'other' })}
        />
      )
    return (
      <LocationInput
        name={name}
        value={trip[name]}
        set={(text) => {
          if (quick && !byHour && !text)
            change({ [name]: '', service: standard, manualService: false })
          else bind(name).set(text)
        }}
        commit={(text, selected) => {
          const route = { ...trip, [name]: text }
          if (quick) {
            const service = byHour
              ? hourly
              : detectService({ ...route, service: standard, manualService: false })
            if (selected || service !== trip.service)
              change({ [name]: text, service, manualService: false })
            return
          }
          const detected = detectService(route)
          if (trip.service !== standard || detected === standard) {
            if (selected) change({ [name]: text })
            return
          }
          change({ [name]: text, service: detected })
          if (selected)
            requestAnimationFrame(() => {
              if (document.activeElement === document.body)
                document.getElementById(name)?.focus({ preventScroll: true })
            })
        }}
        errors={errors}
        clearError={() => {
          if (errors[name]) clear(name)
        }}
      />
    )
  }
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const issues = journeyErrors(trip, quick)
    if (issues.bags) setExpanded(true)
    if (!check(issues)) return
    if (next) return next()
    change({ service: detectService(trip) })
    navigate('/reservation')
  }
  function chooseMode(mode: Trip['mode']) {
    if (mode === trip.mode) return
    if (mode === 'hourly') change({ service: hourly })
    else if (byHour) {
      const service = quick
        ? detectService({ ...trip, mode, service: standard, manualService: false })
        : standard
      change({ mode, service, manualService: false })
    } else change({ mode })
    clear()
  }
  const checkedBags = (
    <Field {...bind('bags')} label="Checked bags" type="number" inputMode="numeric" min="0" />
  )
  const terminalDetails =
    type === 'Airport' ? (
      <Field
        {...bind('flight')}
        required={false}
        label="Flight number (optional)"
        icon={Plane}
        placeholder="Airline code and number"
      />
    ) : type === 'Cruise terminal' ? (
      <Field
        {...bind('ship')}
        required={false}
        label="Cruise ship (optional)"
        icon={Ship}
        placeholder="Ship name"
      />
    ) : null
  const available = fleet.filter((v) => !capacityIssue(v, trip))
  return (
    <form
      noValidate
      onSubmit={submit}
      onInput={onInput}
      autoComplete="off"
      className={quick ? 'planner' : 'journey'}
    >
      <div className="plan-head">
        {quick && <h2>Plan your ride</h2>}
        <div className="modes" role="group" aria-label="Trip type">
          {modes.map(([mode, label, Icon]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={trip.mode === mode}
              onClick={() => chooseMode(mode)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
        <span className="zone">
          <Globe2 />
          Pacific Time
        </span>
      </div>
      {!quick && !byHour && (
        <div className={type ? 'pair' : ''}>
          <Field
            {...bind('service')}
            set={(service) => {
              change({ service, manualService: true })
              if (service === hourly)
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLElement>('.journey .modes [aria-pressed="true"]')
                    ?.focus(),
                )
              clear()
            }}
            label="Service"
            placeholder="Select a service"
            options={options}
          />
          {type && (
            <Field
              label={type + ' direction'}
              name="direction"
              value={end ?? 'pickup'}
              errors={errors}
              required
              set={() => swap()}
              options={[
                { value: 'pickup', label: 'Pickup' },
                { value: 'destination', label: 'Drop-off' },
              ]}
            />
          )}
        </div>
      )}
      {trip.mode === 'multi-city' && (
        <p className="ride-label">
          Ride 1 <span>Same passengers and vehicle throughout</span>
        </p>
      )}
      <div className="locations">
        {location('pickup')}
        {!byHour && (
          <button
            type="button"
            className="swap"
            aria-label="Swap pickup and destination"
            onClick={swap}
          >
            <ArrowLeftRight />
          </button>
        )}
        {!byHour ? (
          location('destination')
        ) : (
          <Field
            {...bind('duration')}
            label="Duration (hours)"
            type="number"
            step="0.25"
            min="0.25"
            max="24"
            inputMode="decimal"
            placeholder="0.25 to 24 hours"
          />
        )}
      </div>
      {quick ? (
        <details
          className="trip-options"
          open={expanded}
          onToggle={(event) => setExpanded(event.currentTarget.open)}
        >
          <summary>
            <Plus aria-hidden />
            Trip details
            <span>
              {type === 'Airport'
                ? 'Bags, vehicle & flight'
                : type
                  ? 'Bags, vehicle & ship'
                  : 'Bags & vehicle'}
            </span>
          </summary>
          <div className="trip-fields">
            {checkedBags}
            <Field
              name="vehicle"
              label="Preferred vehicle"
              errors={errors}
              value={trip.vehicle}
              set={(id) => change({ vehicle: available.find((v) => v.id === id)?.id ?? '' })}
              options={[
                { value: '', label: 'Choose later' },
                ...available.map(({ id, name }) => ({ value: id, label: name })),
              ]}
            />
            {terminalDetails}
          </div>
          <p className="small" role="status">
            {available.length
              ? 'Vehicle choices reflect your passenger and luggage counts.'
              : 'No single vehicle fits this party. Contact us for group travel.'}
          </p>
        </details>
      ) : (
        terminalDetails
      )}
      <div className="schedule">
        <Field
          {...bind('date')}
          label={byHour ? 'Start date' : 'Pickup date'}
          type="date"
          min={today()}
        />
        <Field
          {...bind('time')}
          label={byHour ? 'Start time' : 'Pickup time'}
          type="time"
          date={trip.date}
        />
        {round && (
          <>
            <Field
              {...bind('returnDate')}
              label="Return date"
              type="date"
              min={trip.date || today()}
            />
            <Field
              {...bind('returnTime')}
              label="Return time"
              type="time"
              date={trip.returnDate}
              after={trip.date === trip.returnDate ? trip.time : undefined}
            />
          </>
        )}
        <Field
          {...bind('passengers')}
          label="Passengers"
          type="number"
          inputMode="numeric"
          min="1"
        />
        {!quick && checkedBags}
        {quick && trip.mode !== 'multi-city' && (
          <button className="btn">
            Continue <ArrowRight />
          </button>
        )}
      </div>
      {trip.mode === 'multi-city' && <ExtraLegs errors={errors} clear={clear} />}
      {quick && trip.mode === 'multi-city' && (
        <button className="btn">
          Continue <ArrowRight />
        </button>
      )}
      {!quick && <Luggage errors={errors} clear={clear} />}
      {round && (
        <p className="small">
          Return from {trip.destination || 'your destination'} to{' '}
          {trip.pickup || 'your pickup point'} with the same vehicle and party.
        </p>
      )}
      {!quick && (
        <>
          <Field
            {...bind('itinerary')}
            label={byHour ? 'Itinerary (optional)' : 'Special requests (optional)'}
            required={false}
            multiline
            placeholder={
              byHour
                ? 'Stops and time at each location'
                : 'Entrance, accessibility needs or pickup preferences'
            }
          />
          <ContinueAction>
            {editing && trip.vehicle ? 'Return to review' : 'Choose a vehicle'}
          </ContinueAction>
        </>
      )}
    </form>
  )
}
