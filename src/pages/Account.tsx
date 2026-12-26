import { Navigate, NavLink, useLocation, useParams } from 'react-router-dom'
import { CalendarDays, LayoutGrid, LogOut, MapPin, UserRound } from 'lucide-react'
import { usePage } from '../components/Shared'
import { useBooking } from '../booking/Booking'
import { useAccount } from '../account/Account'
import { Access, Settings } from '../account/Access'
import { Overview, Bookings, RideDetails } from '../account/Rides'
import { Places } from '../account/Places'

const tabs = [
  { label: 'Overview', icon: LayoutGrid, path: '' },
  { label: 'My bookings', icon: CalendarDays, path: '/bookings' },
  { label: 'Saved places', icon: MapPin, path: '/places' },
  { label: 'Profile', icon: UserRound, path: '/profile' },
]
const titles: Record<string, string> = {
  'sign-in': 'Sign in',
  create: 'Create account',
  forgot: 'Reset password',
  overview: 'My account',
  bookings: 'My bookings',
  booking: 'Booking details',
  places: 'Saved places',
  profile: 'My profile',
}
export function AccountPage() {
  const { section = 'overview' } = useParams()
  const { state } = useLocation()
  const { account, leave } = useAccount()
  const { reset } = useBooking()
  const access = ['sign-in', 'create', 'forgot'].includes(section)
  usePage(
    titles[section] ?? 'My account',
    'Manage your Highline trips, saved places and passenger preferences.',
  )
  if (!account)
    return access ? (
      <Access page={section} key={section} />
    ) : (
      <Navigate replace to="/account/sign-in" />
    )
  if (access || !Object.hasOwn(titles, section)) return <Navigate replace to="/account" />
  const ride = account.rides.find((r) => r.reference === state?.reference)
  if (section === 'booking' && !ride) return <Navigate replace to="/account/bookings" />
  return (
    <div className="wrap member">
      <div className="member-top">
        <div>
          <p className="kicker">Highline account</p>
          <h1>
            {section === 'overview'
              ? 'Welcome, ' + account.profile.first.trim() + '.'
              : titles[section]}
          </h1>
        </div>
        <button
          className="text-link"
          onClick={() => {
            reset()
            leave()
          }}
        >
          <LogOut />
          Sign out
        </button>
      </div>
      <div role="navigation" aria-label="My account" className="member-tabs">
        {tabs.map(({ label, icon: Icon, path }) => (
          <NavLink
            key={path}
            end
            to={'/account' + path}
            className={({ isActive }) =>
              isActive || (section === 'booking' && path === '/bookings') ? 'selected' : ''
            }
          >
            <Icon />
            {label}
          </NavLink>
        ))}
      </div>
      <div className="member-body" key={section}>
        {section === 'overview' && <Overview rides={account.rides} />}
        {section === 'bookings' && <Bookings rides={account.rides} />}
        {section === 'booking' && ride && <RideDetails ride={ride} rides={account.rides} />}
        {section === 'places' && <Places places={account.places} />}
        {section === 'profile' && <Settings profile={account.profile} />}
      </div>
      <p className="small session-note">Changes last until you refresh or sign out.</p>
    </div>
  )
}
