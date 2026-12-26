import { useState } from 'react'
import { Field, useErrors } from '../components/Fields'
import { journeyErrors, today, type Errors } from '../booking/validation'
import type { Trip } from '../booking/model'

type Props = { trip: Trip; save: (t: Trip) => void; close: () => void }
export function Reschedule({ trip, save, close }: Props) {
  const [draft, set] = useState(trip)
  const { errors, check, clear } = useErrors()
  function pair(
    label: string,
    dateName: keyof Errors,
    timeName: keyof Errors,
    date: string,
    time: string,
    change: (date: string, time: string) => void,
    previous?: { date: string; time: string },
  ) {
    return (
      <fieldset key={dateName}>
        <legend>{label}</legend>
        <div className="pair">
          <Field
            required
            name={dateName}
            type="date"
            label="Date"
            min={previous?.date || today()}
            value={date}
            errors={errors}
            set={(d) => {
              change(d, time)
              clear(dateName)
            }}
          />
          <Field
            required
            name={timeName}
            type="time"
            label="Time (PT)"
            date={date}
            after={date === previous?.date ? previous.time : ''}
            value={time}
            errors={errors}
            set={(t) => {
              change(date, t)
              clear(timeName)
            }}
          />
        </div>
      </fieldset>
    )
  }
  return (
    <form
      className="account-form reschedule"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (check(journeyErrors(draft))) save(draft)
      }}
    >
      {pair('Pickup', 'date', 'time', draft.date, draft.time, (date, time) =>
        set({ ...draft, date, time }),
      )}
      {draft.mode === 'round-trip' &&
        pair(
          'Return',
          'returnDate',
          'returnTime',
          draft.returnDate,
          draft.returnTime,
          (returnDate, returnTime) => set({ ...draft, returnDate, returnTime }),
          draft,
        )}
      {draft.legs.map((leg, i) =>
        pair(
          'Ride ' + (i + 2),
          `leg${i}-date`,
          `leg${i}-time`,
          leg.date,
          leg.time,
          (date, time) =>
            set({ ...draft, legs: draft.legs.map((l, j) => (i === j ? { ...l, date, time } : l)) }),
          draft.legs[i - 1] ?? draft,
        ),
      )}
      <div className="actions">
        <button className="btn">Save schedule</button>
        <button className="text-link" type="button" onClick={close}>
          Discard changes
        </button>
      </div>
    </form>
  )
}
