import { useAccount } from '../account/Account'
import { startTransition, useLayoutEffect, useState } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useBooking } from '../booking/Booking'
import { Journey } from '../booking/Journey'
import { PickVehicle, Traveller } from '../booking/Steps'
import { AdditionalServices } from '../booking/AdditionalServices'
import { Summary, TripDetails } from '../booking/Summary'
import { Payment, type Receipt } from '../booking/Payment'
import { Confirmation } from '../booking/Confirmation'
import { ContinueAction } from '../booking/ContinueAction'
import { vehiclePrompt } from '../booking/model'
import { firstIncomplete } from '../booking/validation'
import { usePage } from '../components/Shared'

const stages = ['', 'vehicle', 'extras', 'passenger', 'review', 'payment', 'confirmation']
const labels = ['Journey', 'Vehicle', 'Extras', 'Passenger', 'Review', 'Payment']
const headings = [
  'Plan your journey',
  'Choose your vehicle',
  'Additional services',
  'Passenger details',
  'Review your booking',
  'Payment',
  'Your itinerary is ready.',
]
const path = (i: number) => '/reservation' + (i ? '/' + stages[i] : '')

export function Reservation() {
  const { stage = '' } = useParams()
  const step = stages.indexOf(stage)
  const navigate = useNavigate()
  const { account, update } = useAccount()
  const { trip, reset } = useBooking()
  const [reached, unlock] = useState(0)
  const [revision, revise] = useState(0)
  const [receipt, setReceipt] = useState<Receipt>()
  const [notice, notify] = useState('')
  const editing = reached >= 4 && step < 4
  usePage(
    headings[step] ?? headings[0],
    'Plan your pickup, select a vehicle and review your itinerary with Highline.',
  )
  useLayoutEffect(() => {
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [stage, revision])

  function go(index: number, message = '') {
    notify(message)
    unlock((current) => Math.max(current, index))
    navigate(path(index))
  }
  function restart() {
    reset()
    setReceipt(undefined)
    unlock(0)
    notify('')
    revise((n) => n + 1)
    navigate(path(0), { replace: true })
  }
  function validate() {
    const missing = firstIncomplete(trip)
    if (missing === 4) return true
    go(
      missing,
      missing === 0
        ? 'Please check your pickup and return times in Pacific Time.'
        : missing === 1
          ? vehiclePrompt(trip)
          : missing === 2
            ? 'Check your child seats, stops and gratuity for the updated journey.'
            : 'Check your passenger details.',
    )
    return false
  }
  function next() {
    if (editing || step === 3) {
      if (validate()) go(4)
    } else go(step + 1)
  }
  function complete(result: Receipt) {
    // Commit the receipt and the new route together so the guard never sees an empty payment.
    startTransition(() => {
      if (account) update({ rides: [result, ...account.rides] })
      setReceipt(result)
      reset()
      unlock(0)
      navigate(path(6), { replace: true })
    })
  }

  if (step === 6 && receipt)
    return (
      <div className="wrap booking confirmed">
        <Confirmation receipt={receipt} restart={restart} />
      </div>
    )
  if (step < 0 || step > reached) return <Navigate to={path(0)} replace />
  // A history entry can outlive the inputs that originally unlocked it.
  const missing = firstIncomplete(trip)
  if (missing < 4 && step > missing) return <Navigate to={path(missing)} replace />

  return (
    <div className="wrap booking">
      <p className="kicker">
        Reservations <span>· Step {step + 1} of 6</span>
      </p>
      <h1 tabIndex={-1}>{headings[step]}</h1>
      <ol aria-label="Reservation progress" className="progress">
        {labels.map((label, i) => (
          <li
            className={i <= step ? 'active' : ''}
            key={label}
            aria-current={i === step ? 'step' : undefined}
          >
            {i < step ? (
              <button type="button" onClick={() => go(i)} aria-label={'Back to ' + label}>
                <span>
                  <Check />
                </span>
                {label}
              </button>
            ) : (
              <>
                <span>{i + 1}</span>
                {label}
              </>
            )}
          </li>
        ))}
      </ol>
      {notice && (
        <p className="error" role="alert">
          {notice}
        </p>
      )}
      <div className="booking-grid">
        <Summary key={step} trip={trip} />
        <div key={step + '-' + revision} className="stage">
          {step === 0 && <Journey next={next} editing={editing} />}
          {step === 1 && <PickVehicle next={next} editing={editing} edit={() => go(0)} />}
          {step === 2 && <AdditionalServices next={next} editing={editing} />}
          {step === 3 && <Traveller next={next} editing={editing} />}
          {step === 4 && (
            <div className="review">
              <TripDetails trip={trip} edit={go} />
              <ContinueAction
                onClick={() => {
                  if (validate()) go(5)
                }}
              >
                Continue to Payment
              </ContinueAction>
            </div>
          )}
          {step === 5 && <Payment trip={trip} validate={validate} complete={complete} />}
          {step > 0 && (
            <button className="text-link back" onClick={() => go(step - 1)}>
              <ArrowLeft />
              {step === 5 ? 'Back to review' : 'Back'}
            </button>
          )}
        </div>
      </div>
      <button className="reset" onClick={restart}>
        Clear details and start over
      </button>
    </div>
  )
}
