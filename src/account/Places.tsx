import { useState } from 'react'
import { BriefcaseBusiness, House, MapPin, Pencil, Plus } from 'lucide-react'
import { Field, useErrors } from '../components/Fields'
import { useAccount } from './Account'
import type { Place } from './model'

export function Places({ places }: { places: Place[] }) {
  const { update } = useAccount()
  const [editor, edit] = useState<number | null>(null)
  const [draft, set] = useState<Place>({ label: '', address: '' })
  const [removing, remove] = useState(false)
  const { errors, check, onInput, clear } = useErrors()
  function open(index: number) {
    clear()
    set(places[index] ?? { label: '', address: '' })
    remove(false)
    edit(index)
  }
  if (editor !== null)
    return (
      <form
        className="account-form"
        noValidate
        onInput={onInput}
        onSubmit={(e) => {
          e.preventDefault()
          const label = draft.label.trim()
          const address = draft.address.trim()
          const duplicate = places.some(
            (p, i) => editor !== i && p.label.toLowerCase() === label.toLowerCase(),
          )
          if (
            !check({
              ...(!label || duplicate
                ? { name: duplicate ? 'Choose a different label.' : 'Enter a label.' }
                : {}),
              ...(!address ? { pickup: 'Enter an address.' } : {}),
            })
          )
            return
          const next = places.slice()
          next[editor] = { label, address }
          update({ places: next })
          edit(null)
        }}
      >
        <h2>{places[editor] ? 'Edit place' : 'Add a place'}</h2>
        <Field
          name="name"
          required
          label="Label"
          placeholder="Home, office or hotel"
          errors={errors}
          value={draft.label}
          set={(label) => set({ ...draft, label })}
        />
        <Field
          name="pickup"
          required
          label="Address"
          errors={errors}
          value={draft.address}
          set={(address) => set({ ...draft, address })}
        />
        <div className="actions">
          <button className="btn">Save place</button>
          <button type="button" className="text-link" onClick={() => edit(null)}>
            Cancel
          </button>
          {places[editor] && !removing && (
            <button type="button" className="text-link danger" onClick={() => remove(true)}>
              Remove place
            </button>
          )}
        </div>
        {removing && (
          <div className="actions" role="group" aria-label="Remove this place?">
            <button
              type="button"
              className="text-link danger"
              onClick={() => {
                update({ places: places.filter((_, i) => i !== editor) })
                edit(null)
              }}
            >
              Confirm removal
            </button>
            <button type="button" className="text-link" onClick={() => remove(false)}>
              Keep place
            </button>
          </div>
        )}
      </form>
    )
  return (
    <>
      <div className="place-lead">
        <p>Choose a saved place by name when planning your next ride.</p>
        <button className="btn" onClick={() => open(places.length)}>
          <Plus />
          Add a place
        </button>
      </div>
      <div className="member-places">
        {places.map(({ label, address }, index) => {
          const Icon = label === 'Home' ? House : label === 'Work' ? BriefcaseBusiness : MapPin
          return (
            <div key={label}>
              <Icon />
              <h2>{label}</h2>
              <p>{address}</p>
              <button
                className="text-link"
                aria-label={'Edit ' + label}
                onClick={() => open(index)}
              >
                <Pencil />
                Edit
              </button>
            </div>
          )
        })}
      </div>
    </>
  )
}
