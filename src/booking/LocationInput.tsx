import { useRef, useState } from 'react'
import { Building2, Hotel, Landmark, MapPin, Navigation, Plane, Ship, X } from 'lucide-react'
import { useAccount } from '../account/Account'
import { FieldMenu } from '../components/FieldMenu'
import { suggestions } from '../data/locations'
import type { Errors } from './validation'

const icons = {
  Airport: Plane,
  Hotel,
  'Cruise terminal': Ship,
  Landmark,
  City: Building2,
  Address: MapPin,
}
type Props = {
  name: 'pickup' | 'destination' | `leg${number}-pickup` | `leg${number}-destination`
  value: string
  set: (v: string) => void
  errors: Errors
  clearError: () => void
  commit: (v: string, selected: boolean) => void
}

export function LocationInput({ name, value, set, errors, clearError, commit }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [open, show] = useState(false)
  const [active, highlight] = useState(-1)
  const list = name + '-places'
  const { account } = useAccount()
  const saved = (account?.places ?? [])
    .filter(({ label, address }) =>
      (label + ' ' + address).toLowerCase().includes(value.trim().toLowerCase()),
    )
    .map(({ label, address }) => ({
      id: 'saved-' + label,
      category: 'Address' as const,
      name: address,
      label,
    }))
  const results = [
    ...saved,
    ...suggestions(value).filter((place) => !saved.some((p) => p.name === place.name)),
  ]
  const pickup = name.endsWith('pickup')
  const label = pickup ? 'Pickup location' : 'Destination'
  const Icon = pickup ? MapPin : Navigation
  const error = errors[name]
  function update(text: string, expanded: boolean) {
    if (expanded) set(text)
    else commit(text, true)
    clearError()
    highlight(-1)
    show(expanded)
  }
  function keys(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      show(false)
      highlight(-1)
    }
    if (open && event.key === 'Enter' && results[active]) {
      event.preventDefault()
      update(results[active].name, false)
    }
    if (['ArrowUp', 'ArrowDown'].includes(event.key) && results.length) {
      event.preventDefault()
      show(true)
      const index =
        event.key === 'ArrowDown'
          ? (active + 1) % results.length
          : active <= 0
            ? results.length - 1
            : active - 1
      highlight(index)
      requestAnimationFrame(() =>
        document.getElementById(list + index)?.scrollIntoView({ block: 'nearest' }),
      )
    }
  }
  return (
    <div className={'field field-' + name}>
      <label htmlFor={name}>{label}</label>
      <div className="control search">
        <Icon aria-hidden />
        <input
          id={name}
          name={name}
          ref={input}
          required
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? list : undefined}
          aria-activedescendant={open && results[active] ? list + active : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? name + '-error' : undefined}
          value={value}
          placeholder={pickup ? 'Address, airport or hotel' : 'Where are you going?'}
          onFocus={() => show(!error)}
          onClick={() => show(true)}
          onKeyDown={keys}
          onBlur={() => {
            if (value) commit(value, false)
            show(false)
            highlight(-1)
          }}
          onChange={(e) => update(e.target.value, true)}
        />
        {value && (
          <button
            className="erase"
            aria-label={'Clear ' + label.toLowerCase()}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              input.current?.focus()
              update('', true)
            }}
          >
            <X />
          </button>
        )}
        {open && (
          <FieldMenu label={label}>
            <ul id={list} role="listbox" tabIndex={-1} aria-label={label + ' suggestions'}>
              {results.map((place, index) => {
                const Symbol = icons[place.category]
                return (
                  <li
                    key={place.id}
                    id={list + index}
                    role="option"
                    aria-selected={active === index}
                    onClick={() => update(place.name, false)}
                    onMouseEnter={() => highlight(index)}
                  >
                    <Symbol aria-hidden />
                    <span>
                      {place.name}
                      <small>{'label' in place ? String(place.label) : place.category}</small>
                    </span>
                  </li>
                )
              })}
            </ul>
            {!results.length && (
              <p className="small" role="status">
                No matches. You can use the address as entered.
              </p>
            )}
          </FieldMenu>
        )}
      </div>
      {error && (
        <div className="error" role="alert" id={name + '-error'}>
          {error}
        </div>
      )}
    </div>
  )
}
