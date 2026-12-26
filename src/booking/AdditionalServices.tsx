import { Minus, Plus } from 'lucide-react'
import { ContinueAction } from './ContinueAction'
import { Field, useErrors } from '../components/Fields'
import { useBooking } from './Booking'
import { greetingLeg } from './model'
import { extras, money, tips } from './pricing'
import { extraErrors, type Errors } from './validation'

type CounterProps = {
  label: string
  value: number
  max: number
  set: (v: number) => void
  error?: string
}
function Counter({ label, value, max, set, error }: CounterProps) {
  return (
    <div className="counter">
      <button
        type="button"
        aria-label={'Remove ' + label}
        aria-invalid={!!error}
        aria-describedby={error ? 'seat-error' : undefined}
        disabled={value === 0}
        onClick={() => set(value - 1)}
      >
        <Minus />
      </button>
      <output aria-label={label + ' quantity'}>
        <span key={value}>{value}</span>
      </output>
      <button
        type="button"
        aria-label={'Add ' + label}
        disabled={value >= max}
        onClick={() => set(value + 1)}
      >
        <Plus />
      </button>
    </div>
  )
}

function Stops({
  returning = false,
  errors,
  clear,
}: {
  returning?: boolean
  errors: Errors
  clear: () => void
}) {
  const { trip, change } = useBooking()
  const key = returning ? 'returnStops' : 'stops'
  const stops = trip[key]
  const label = returning
    ? 'Return stop'
    : trip.mode === 'multi-city'
      ? 'Ride 1 stop'
      : 'Extra stop'
  return (
    <div>
      <div className="extra">
        <div>
          <strong>{label}s</strong>
          <p className="small">
            {money(extras.stop)} each · up to {extras.maxStops}
          </p>
        </div>
        <Counter
          label={label.toLowerCase()}
          value={stops.length}
          max={extras.maxStops}
          set={(n) => {
            change({ [key]: n > stops.length ? [...stops, ''] : stops.slice(0, n) })
            clear()
          }}
        />
      </div>
      {stops.map((value, i) => (
        <Field
          key={i}
          name={returning ? `returnStop${i}` : `stop${i}`}
          label={label + ' ' + (i + 1)}
          placeholder="Enter an address"
          value={value}
          errors={errors}
          required
          set={(text) => change({ [key]: stops.map((s, index) => (index === i ? text : s)) })}
        />
      ))}
    </div>
  )
}

export function AdditionalServices({ next, editing }: { next: () => void; editing: boolean }) {
  const { trip, change } = useBooking()
  const { errors, check, clear, onInput } = useErrors()
  const leg = greetingLeg(trip)
  const seatLimit = Math.min(extras.maxSeats, +trip.passengers)
  return (
    <form
      className="extras"
      noValidate
      autoComplete="off"
      onInput={onInput}
      onSubmit={(e) => {
        e.preventDefault()
        if (check(extraErrors(trip))) next()
      }}
    >
      <p>Choose any extras for your ride, or continue without them.</p>
      {leg && (
        <label className="extra">
          <span>
            <strong>Meet &amp; greet</strong>
            <span className="small">
              {money(extras.greet)} · {leg === 'return' ? 'Return pickup' : 'At pickup'}
            </span>
          </span>
          <input
            type="checkbox"
            checked={trip.greet}
            onChange={(e) => change({ greet: e.target.checked })}
          />
        </label>
      )}
      <div>
        <div className="extra">
          <div>
            <strong>Child seats</strong>
            <p className="small">
              {money(extras.seat)} each · up to {seatLimit}
            </p>
          </div>
          <Counter
            label="child seat"
            value={trip.seats}
            max={seatLimit}
            error={errors.seats}
            set={(seats) => {
              change({ seats })
              clear('seats')
            }}
          />
        </div>
        {errors.seats && (
          <p id="seat-error" className="error" role="alert">
            {errors.seats}
          </p>
        )}
      </div>
      {trip.mode !== 'hourly' && <Stops errors={errors} clear={clear} />}
      {trip.mode === 'round-trip' && <Stops returning errors={errors} clear={clear} />}
      <fieldset className="tip">
        <legend>Gratuity (optional)</legend>
        <p className="small">Percentages apply to the fare including extras.</p>
        <div>
          {tips.map((tip) => (
            <label key={tip}>
              <input
                type="radio"
                name="gratuity"
                value={tip}
                checked={trip.gratuity === tip}
                onChange={() => {
                  change({ gratuity: tip })
                  clear('customTip')
                }}
              />
              {tip === 'none' ? 'None' : tip === 'custom' ? 'Custom' : tip + '%'}
            </label>
          ))}
        </div>
        {trip.gratuity === 'custom' && (
          <Field
            name="customTip"
            label="Gratuity amount (USD)"
            inputMode="decimal"
            required
            errors={errors}
            placeholder="0.00"
            value={trip.customTip}
            set={(customTip) => change({ customTip })}
          />
        )}
      </fieldset>
      <ContinueAction>{editing ? 'Return to review' : 'Passenger details'}</ContinueAction>
    </form>
  )
}
