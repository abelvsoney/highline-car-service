import { useState, type ComponentProps, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Minus, Plus } from 'lucide-react'
import { Picker } from './Pickers'
import type { Errors } from '../booking/validation'

export function useErrors() {
  const [errors, setErrors] = useState<Errors>({})
  function check(next: Errors) {
    setErrors(next)
    const invalid = Object.keys(next).length > 0
    if (invalid)
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
    return !invalid
  }
  function onInput(event: React.FormEvent<HTMLFormElement>) {
    const name = (event.target as HTMLInputElement).name as keyof Errors
    if (errors[name]) setErrors({ ...errors, [name]: undefined })
  }
  return {
    errors,
    check,
    clear: (name?: keyof Errors) =>
      setErrors((previous) => (name ? { ...previous, [name]: undefined } : {})),
    onInput,
  }
}

type FieldProps = {
  name: keyof Errors
  label: string
  errors: Errors
  icon?: LucideIcon
  options?: { value: string; label: string }[]
  multiline?: boolean
  date?: string
  after?: string
  value: string
  set: (value: string) => void
  children?: ReactNode
} & Pick<
  ComponentProps<'input'>,
  'placeholder' | 'max' | 'type' | 'autoComplete' | 'min' | 'step' | 'inputMode' | 'required'
>

export function Field({
  label,
  name,
  errors,
  icon: Icon,
  options,
  multiline,
  date,
  after,
  value,
  set,
  children,
  ...attrs
}: FieldProps) {
  const error = errors[name]
  const props = {
    ...attrs,
    id: name,
    name,
    value,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(event.target.value),
    'aria-invalid': !!error,
    'aria-describedby': error ? name + '-error' : undefined,
  }
  return (
    <div className={'field field-' + name}>
      <label htmlFor={name}>{label}</label>
      <div className="control">
        {options || attrs.type === 'date' || attrs.type === 'time' ? (
          <Picker
            {...{
              options,
              error,
              label,
              name,
              value,
              set,
              date,
              after,
              type: attrs.type,
              placeholder: attrs.placeholder,
              min: String(attrs.min ?? ''),
            }}
          />
        ) : attrs.type === 'number' ? (
          <Quantity
            name={name}
            label={name === 'bags' ? 'Bags' : label}
            value={value}
            set={set}
            min={Number(attrs.min)}
            max={Number(attrs.max || Number.MAX_SAFE_INTEGER)}
            step={Number(attrs.step || 1)}
            error={error}
            placeholder={attrs.placeholder}
          />
        ) : multiline ? (
          <textarea rows={4} {...props} />
        ) : (
          <>
            {Icon && <Icon aria-hidden size={19} />}
            <input {...props} />
          </>
        )}
        {children}
      </div>
      {error && (
        <div className="error" role="alert" id={name + '-error'}>
          {error}
        </div>
      )}
    </div>
  )
}
function Quantity({
  name,
  label,
  value,
  set,
  min,
  max,
  step,
  error,
  placeholder,
}: {
  name: string
  label: string
  value: string
  set: (v: string) => void
  min: number
  max: number
  step: number
  error?: string
  placeholder?: string
}) {
  const current = Number(value) || 0
  function adjust(direction: number) {
    const base = step === 1 ? Math.round(current) : Math.round(current / step) * step
    set(String(Math.max(min, Math.min(max, base + direction * step))))
  }
  return (
    <div className="quantity">
      <button
        type="button"
        aria-label={'Decrease ' + label.toLowerCase()}
        disabled={current <= min}
        onClick={() => adjust(-1)}
      >
        <Minus />
      </button>
      <input
        id={name}
        name={name}
        required
        type="text"
        autoComplete="off"
        role="spinbutton"
        aria-valuenow={value && Number.isFinite(+value) ? +value : undefined}
        aria-valuemin={min}
        aria-valuemax={max === Number.MAX_SAFE_INTEGER ? undefined : max}
        aria-invalid={!!error}
        aria-describedby={error ? name + '-error' : undefined}
        value={value}
        placeholder={placeholder}
        inputMode={step === 1 ? 'numeric' : 'decimal'}
        onFocus={(e) => e.target.select()}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
          e.preventDefault()
          adjust(e.key === 'ArrowDown' ? -1 : 1)
        }}
      />
      <button
        type="button"
        aria-label={'Increase ' + label.toLowerCase()}
        disabled={current >= max}
        onClick={() => adjust(1)}
      >
        <Plus />
      </button>
    </div>
  )
}
