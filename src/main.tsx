import { StrictMode, useEffect, useLayoutEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { AccountProvider, useAccount } from './account/Account'
import { AccountPage } from './pages/Account'
import { Menu, UserRound, X } from 'lucide-react'
import { BookingProvider } from './booking/Booking'
import { Home } from './pages/Home'
import { About, Services, ServiceDetail, Vehicles, Missing } from './pages/Explore'
import { Contact } from './pages/Contact'
import { Reservation } from './pages/Reservation'
import './styles/base.css'
import './styles/pages.css'
import './styles/forms.css'
import './styles/checkout.css'
import './styles/pickers.css'

import './styles/discovery.css'
import './styles/comparison.css'
import './styles/planner.css'
import './styles/summary.css'
import './styles/confirmation.css'
import './styles/account.css'
import './styles/motion.css'
import { BrandMark, CallHighline } from './components/Shared'
import { Links, Footer } from './components/Navigation'
import { Areas } from './pages/Areas'
import { Rates } from './pages/Rates'
import { VehicleDetail, ComparisonPage } from './pages/VehicleDetail'

function Header() {
  const { account } = useAccount()
  const accountPath = account ? '/account' : '/account/sign-in'
  const accountLabel = account ? 'My account' : 'Sign in'
  const menu = useRef<HTMLDialogElement>(null)
  const location = useLocation()
  const previousKey = useRef(location.key)
  useLayoutEffect(() => {
    if (previousKey.current === location.key) return
    previousKey.current = location.key
    menu.current?.close()
    window.scrollTo(0, 0)
    document.getElementById('main')?.focus({ preventScroll: true })
  }, [location.key])

  useEffect(() => {
    const wide = matchMedia('(min-width: 1051px)')
    const close = () => {
      if (wide.matches) menu.current?.close()
    }
    wide.addEventListener('change', close)
    return () => wide.removeEventListener('change', close)
  }, [])
  return (
    <header>
      <div className="wrap bar">
        <Link to="/" aria-label="Highline home" className="brand">
          <BrandMark header />
        </Link>
        <nav aria-label="Main">
          <Links />
        </nav>
        <CallHighline />
        <Link
          to={accountPath}
          className="account-link"
          title={accountLabel}
          aria-label={accountLabel}
        >
          {account ? (
            <span>{account.profile.first.trim().slice(0, 1).toUpperCase()}</span>
          ) : (
            <UserRound />
          )}
        </Link>
        <Link className="btn" to="/reservation">
          Book Now
        </Link>
        <button
          className="menu"
          aria-haspopup="dialog"
          aria-label="Open menu"
          onClick={() => menu.current?.showModal()}
        >
          <Menu />
        </button>
      </div>
      <dialog
        ref={menu}
        aria-label="Navigation"
        onClick={(e) => {
          if (e.target === menu.current) menu.current.close()
        }}
      >
        <div className="wrap menu-content">
          <button className="menu" aria-label="Close menu" onClick={() => menu.current?.close()}>
            <X />
          </button>
          <nav aria-label="Mobile">
            <NavLink to="/">Home</NavLink>
            <Links mobile />
            <Link to={accountPath}>{accountLabel}</Link>
            <CallHighline />
            <Link className="btn" to="/reservation">
              Book Now
            </Link>
          </nav>
        </div>
      </dialog>
    </header>
  )
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AccountProvider>
        <BookingProvider>
          <a className="skip" href="#main">
            Skip to content
          </a>
          <Header />
          <main id="main" tabIndex={-1}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Services />} />
              <Route path="/services/:slug" element={<ServiceDetail />} />
              <Route path="/fleet" element={<Vehicles />} />
              <Route path="/fleet/compare" element={<ComparisonPage />} />
              <Route path="/fleet/:id" element={<VehicleDetail />} />
              <Route path="/service-areas" element={<Areas />} />
              <Route path="/rates" element={<Rates />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/reservation/:stage?" element={<Reservation />} />
              <Route path="/account/:section?" element={<AccountPage />} />
              <Route path="*" element={<Missing />} />
            </Routes>
          </main>
          <Footer />
        </BookingProvider>
      </AccountProvider>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
