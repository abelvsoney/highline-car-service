import { useState } from 'react'
import { Plus, X, Luggage as Case, Check } from 'lucide-react'
import { Field } from '../components/Fields'
import { useBooking } from './Booking'
import { LocationInput } from './LocationInput'
import { bagSpaces, newLeg, oversizedItems, type Leg } from './model'
import { today, type Errors } from './validation'

type Props = { errors: Errors; clear: (name?: keyof Errors) => void }
export function ExtraLegs({ errors, clear }: Props) {
  const { trip, change } = useBooking()
  return (
    <div className="more-rides">
      {trip.legs.map((leg, i) => {
        const previous = trip.legs[i - 1] ?? trip
        function bind(key: keyof Leg) {
          const name = `leg${i}-${key}` as const
          return {
            name,
            errors,
            value: leg[key],
            set: (value: string) => {
              change({ legs: trip.legs.map((l, j) => (i === j ? { ...l, [key]: value } : l)) })
              if (errors[name]) clear(name)
            },
          }
        }
        return (
          <fieldset key={i}>
            <legend>Ride {i + 2}</legend>
            {trip.legs.length > 1 && (
              <button
                type="button"
                className="remove-leg"
                aria-label={'Remove ride ' + (i + 2)}
                onClick={() => {
                  change({ legs: trip.legs.filter((_, j) => i !== j) })
                  clear()
                }}
              >
                <X /> Remove
              </button>
            )}
            <div className="pair">
              {(['pickup', 'destination'] as const).map((k) => {
                const field = bind(k)
                return (
                  <LocationInput
                    key={k}
                    {...field}
                    name={`leg${i}-${k}`}
                    clearError={() => {
                      if (errors[field.name]) clear(field.name)
                    }}
                    commit={(value, selected) => {
                      if (selected) field.set(value)
                    }}
                  />
                )
              })}
            </div>
            <div className="pair">
              <Field
                {...bind('date')}
                label="Pickup date"
                type="date"
                min={previous.date > today() ? previous.date : today()}
              />
              <Field
                {...bind('time')}
                label="Pickup time"
                type="time"
                date={leg.date}
                after={leg.date === previous.date ? previous.time : undefined}
              />
            </div>
          </fieldset>
        )
      })}
      <button
        className="text-link"
        type="button"
        onClick={() => {
          change({ legs: [...trip.legs, newLeg(trip.legs.at(-1)?.destination)] })
          requestAnimationFrame(() =>
            document.getElementById('leg' + trip.legs.length + '-pickup')?.focus(),
          )
        }}
      >
        <Plus />
        Add another ride
      </button>
    </div>
  )
}

export function Luggage({ errors, clear }: Props) {
  const { trip, change } = useBooking()
  const [open, setOpen] = useState(false)
  const count = bagSpaces(trip)
  return (
    <details
      className="luggage"
      open={open || !!errors.carryOns || !!errors.personal}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        <Case /> Luggage details{' '}
        <span aria-live="polite">
          {Number.isSafeInteger(count) && count >= 0
            ? count + (count === 1 ? ' space' : ' spaces')
            : ''}
        </span>
        <Plus />
      </summary>
      <div className="pair">
        {(['carryOns', 'personal'] as const).map((key, i) => (
          <Field
            key={key}
            name={key}
            errors={errors}
            label={i ? 'Personal items' : 'Carry-ons'}
            type="number"
            min="0"
            value={trip[key]}
            set={(value) => {
              change({ [key]: value })
              clear(key)
            }}
          />
        ))}
      </div>
      <fieldset>
        <legend>Oversized items</legend>
        <div className="items">
          {oversizedItems.map((item) => {
            const selected = trip.oversized.includes(item)
            return (
              <button
                key={item}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  change({
                    oversized: selected
                      ? trip.oversized.filter((v) => v !== item)
                      : [...trip.oversized, item],
                  })
                }
              >
                {selected ? <Check /> : <Plus />}
                {item}
              </button>
            )
          })}
        </div>
      </fieldset>
      <p className="small">
        Allow one space per checked bag, one for every two carry-ons and two per oversized item.
        Personal items stay with you. Add sizes or extra pieces in the notes.
      </p>
    </details>
  )
}
