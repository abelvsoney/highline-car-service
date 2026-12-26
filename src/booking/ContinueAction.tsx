import { ArrowRight } from 'lucide-react'
import { useBooking } from './Booking'
import { fare, money } from './pricing'

type ActionProps = { children: string; disabled?: boolean; onClick?: () => void }

// A single submit target in the tab order, pinned only while its form is on screen.
export function ContinueAction({ children, disabled, onClick }: ActionProps) {
  const { trip } = useBooking()
  const estimate = fare(trip)
  return (
    <div className="continue-action">
      {estimate && (
        <span className="action-total">
          Estimated total<strong>{money(estimate.total)}</strong>
        </span>
      )}
      <button
        type={onClick ? 'button' : 'submit'}
        className="btn"
        disabled={disabled}
        onClick={onClick}
      >
        {children}
        <ArrowRight />
      </button>
    </div>
  )
}
