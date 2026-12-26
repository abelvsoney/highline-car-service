import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  X,
} from 'lucide-react'
import { FieldMenu } from './FieldMenu'
import { addDays, clockValue, displayDay, displayTime, moveMonth, two } from '../booking/dates'
import { today, pickupErrors, suggestedTime } from '../booking/validation'

type Option = { value: string; label: string }
type PickerProps = {
  name: string
  label: string
  value: string
  set: (v: string) => void
  options?: Option[]
  type?: string
  placeholder?: string
  error?: string
  min?: string
  date?: string
  after?: string
}
type PanelProps = { label: string; close: () => void; children: ReactNode; kind: string }
function Panel({ label, close, children, kind }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const previous = document.activeElement
    dialog.showModal()
    if (dialog.classList.contains('clock') && matchMedia('(pointer: coarse)').matches)
      dialog.querySelector<HTMLElement>('.period [aria-pressed=true]')?.focus()
    else dialog.querySelector<HTMLElement>('[data-start]')?.focus()
    return () => {
      dialog.close()
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'picker-panel ' + kind}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          close()
      }}
    >
      <div className="picker-heading">
        <div>
          <h2>{label}</h2>
          <span>Pacific Time</span>
        </div>
        <button type="button" aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}

export function Picker(props: PickerProps) {
  const { name, label, value, placeholder, type, options, set, error } = props
  const [open, show] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const isDate = type === 'date'
  const Icon = isDate ? CalendarDays : Clock3
  const formatted = options
    ? options.find((o) => o.value === value)?.label
    : value && (isDate ? displayDay(value) : displayTime(value))
  const text = formatted || placeholder || (isDate ? 'Select date' : 'Select time')
  function choose(v: string) {
    if (options) trigger.current?.focus({ preventScroll: true })
    show(false)
    if (value !== v) set(v)
  }
  return (
    <>
      <button
        type="button"
        ref={trigger}
        id={name}
        name={name}
        value={value}
        className="picker-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={!!error}
        aria-describedby={error ? name + '-error' : undefined}
        aria-label={label + ', ' + text}
        onClick={() => show(!open)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            show(true)
          }
        }}
      >
        {!options && <Icon />}
        <span className={!formatted ? 'empty-value' : ''}>{text}</span>
        <ChevronDown />
      </button>
      {open && options && (
        <FieldMenu label={label} onDismiss={() => show(false)}>
          <Choices options={options} value={value} choose={choose} />
        </FieldMenu>
      )}
      {open && !options && (
        <Panel label={label} close={() => show(false)} kind={isDate ? 'calendar' : 'clock'}>
          {isDate ? (
            <Calendar value={value} choose={choose} min={props.min || today()} />
          ) : (
            <Clock value={value} choose={choose} date={props.date} after={props.after} />
          )}
        </Panel>
      )}
    </>
  )
}

type Selection = { value: string; choose: (value: string) => void }
function Choices({ value, options, choose }: Selection & { options: Option[] }) {
  const start = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  )
  const [active, setActive] = useState(start)
  const search = useRef({ at: 0, text: '' })
  function keys(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const last = options.length - 1
    const indices: Record<string, number> = {
      ArrowDown: i === last ? 0 : i + 1,
      ArrowUp: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    }
    let index = indices[e.key]
    if (e.key.length === 1 && e.key !== ' ') {
      const now = Date.now()
      const text = (now - search.current.at < 650 ? search.current.text : '') + e.key.toLowerCase()
      search.current = { at: now, text }
      index = options.findIndex((o) => o.label.toLowerCase().startsWith(text))
    }
    if (index === undefined || index < 0) return
    e.preventDefault()
    e.currentTarget.parentElement?.querySelectorAll('button')[index].focus()
  }
  return (
    <div className="choice-list">
      {options.map((option, i) => (
        <button
          key={option.value}
          type="button"
          tabIndex={i === active ? 0 : -1}
          onFocus={() => setActive(i)}
          aria-pressed={value === option.value}
          data-start={i === start || undefined}
          onKeyDown={(e) => keys(e, i)}
          onClick={() => choose(option.value)}
        >
          <span>{option.label}</span>
          {value === option.value && <Check />}
        </button>
      ))}
    </div>
  )
}

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
function Calendar({ value, min, choose }: Selection & { min: string }) {
  const now = today()
  const earliest = min > now ? min : now
  const [cursor, move] = useState(value >= earliest ? value : earliest)
  const [overview, zoom] = useState(false)
  const date = new Date(cursor)
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth()
  const first = cursor.slice(0, 7) + '-01'
  const offset = new Date(first).getUTCDay()
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const grid = useRef<HTMLDivElement>(null)
  const focusDay = useRef(false)
  useLayoutEffect(() => {
    if (focusDay.current) {
      grid.current?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus()
      focusDay.current = false
    }
  }, [cursor, overview])
  function jump(day: string, focus = false) {
    const target = day < earliest ? earliest : day
    focusDay.current = focus && (overview || target !== cursor)
    move(target)
  }
  function keys(e: KeyboardEvent) {
    const deltas: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -date.getUTCDay(),
      End: 6 - date.getUTCDay(),
    }
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      const change = (e.key === 'PageUp' ? -1 : 1) * (e.shiftKey ? 12 : 1)
      if (year === 9999 && change > 0) return
      jump(moveMonth(cursor, change), true)
    } else if (e.key in deltas) {
      if (year === 9999 && month === 11 && date.getUTCDate() + deltas[e.key] > 31) return
      jump(addDays(cursor, deltas[e.key]), true)
    } else return
    e.preventDefault()
  }
  const step = overview ? 12 : 1
  return (
    <div className="calendar-body">
      <div className="month-nav">
        <button
          type="button"
          aria-label={overview ? 'Previous year' : 'Previous month'}
          disabled={overview ? year === +earliest.slice(0, 4) : first <= earliest}
          onClick={() => jump(moveMonth(cursor, -step))}
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          aria-label={
            overview ? year + ', show days' : months[month] + ' ' + year + ', choose month and year'
          }
          aria-live="polite"
          onClick={() => zoom(!overview)}
        >
          {!overview && months[month] + ' '}
          {year}
          <ChevronDown />
        </button>
        <button
          type="button"
          aria-label={overview ? 'Next year' : 'Next month'}
          disabled={year === 9999 && (overview || month === 11)}
          onClick={() => jump(moveMonth(cursor, step))}
        >
          <ChevronRight />
        </button>
      </div>
      {overview ? (
        <div key={year} className="year-grid">
          {months.map((name, i) => (
            <button
              type="button"
              key={name}
              disabled={year + '-' + two(i + 1) < earliest.slice(0, 7)}
              aria-pressed={month === i}
              onClick={() => {
                zoom(false)
                jump(moveMonth(cursor, i - month), true)
              }}
            >
              {name.slice(0, 3)}
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="weekdays" aria-hidden>
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div key={first} ref={grid} className="days" onKeyDown={keys}>
            {Array.from({ length: days }, (_, i) => {
              const key = first.slice(0, 8) + two(i + 1)
              return (
                <button
                  type="button"
                  key={key}
                  style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
                  aria-label={displayDay(key, 'full')}
                  aria-pressed={key === value}
                  aria-current={key === now ? 'date' : undefined}
                  tabIndex={key === cursor ? 0 : -1}
                  data-start={key === cursor || undefined}
                  data-day={key}
                  disabled={key < earliest}
                  onFocus={() => move(key)}
                  onClick={() => choose(key)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
        </>
      )}
      <div className="date-shortcuts">
        <button type="button" disabled={now < earliest} onClick={() => choose(now)}>
          Today
        </button>
        <button
          type="button"
          disabled={addDays(now, 1) < earliest}
          onClick={() => choose(addDays(now, 1))}
        >
          Tomorrow
        </button>
      </div>
    </div>
  )
}

function Clock({ value, date, after, choose }: Selection & { date?: string; after?: string }) {
  const [initial] = useState(() => value || suggestedTime(date || '', after))
  const [h, m] = initial.split(':')
  const [hour, setHour] = useState(two(+h % 12 || 12))
  const [minute, setMinute] = useState(m)
  const [pm, setPm] = useState(+h >= 12)
  const [error, warn] = useState('')
  const time = clockValue(hour, minute, pm)
  function apply() {
    if (!time) return warn('Use hours from 1 to 12 and minutes from 00 to 59.')
    if (after && time <= after)
      return warn(
        after === '23:59'
          ? 'Choose a later date for the return ride.'
          : 'Choose a return time after ' + displayTime(after) + '.',
      )
    const issue = date && pickupErrors(date, time).time
    if (issue)
      return warn(time === '23:59' && date === today() ? 'Choose a later date for pickup.' : issue)
    choose(time)
  }
  function segment(isHour: boolean) {
    const current = isHour ? hour : minute
    const set = isHour ? setHour : setMinute
    const label = isHour ? 'Hour' : 'Minute'
    function step(delta: number) {
      const n = +current + delta
      set(two(isHour ? ((n + 11) % 12) + 1 : (n + 60) % 60))
      warn('')
    }
    return (
      <div className="time-part">
        <button
          type="button"
          aria-label={'Increase ' + label.toLowerCase()}
          onClick={() => step(1)}
        >
          <ChevronUp />
        </button>
        <input
          type="text"
          aria-label={label}
          autoComplete="off"
          inputMode="numeric"
          maxLength={2}
          data-start={isHour || undefined}
          value={current}
          onChange={(e) => {
            set(e.target.value.replace(/\D/g, ''))
            warn('')
          }}
          onFocus={(e) => e.target.select()}
          onBlur={() => {
            if (current) set(two(+current))
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              apply()
            }
            if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              step(e.key === 'ArrowUp' ? 1 : -1)
            }
          }}
        />
        <button
          type="button"
          aria-label={'Decrease ' + label.toLowerCase()}
          onClick={() => step(-1)}
        >
          <ChevronDown />
        </button>
      </div>
    )
  }
  return (
    <div className="clock-body">
      <div className="time-edit">
        {segment(true)}
        <span>:</span>
        {segment(false)}
        <div className="period">
          {[false, true].map((p) => (
            <button
              type="button"
              aria-pressed={p === pm}
              key={String(p)}
              onClick={() => {
                setPm(p)
                warn('')
              }}
            >
              {p ? 'PM' : 'AM'}
            </button>
          ))}
        </div>
      </div>
      <div className="quarters">
        {['00', '15', '30', '45'].map((v) => (
          <button
            type="button"
            key={v}
            aria-pressed={minute === v}
            onClick={() => {
              setMinute(v)
              warn('')
            }}
          >
            :{v}
          </button>
        ))}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="apply-time" type="button" onClick={apply}>
        Set time
        {time && (
          <>
            {' '}
            · <span key={time}>{displayTime(time)}</span>
          </>
        )}
      </button>
    </div>
  )
}
