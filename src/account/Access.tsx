import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Eye, EyeOff, UserRound } from 'lucide-react'
import { Field, useErrors } from '../components/Fields'
import { Photo } from '../components/Shared'
import { initialTrip } from '../booking/model'
import { contactErrors, travellerErrors, type Errors } from '../booking/validation'
import { useAccount } from './Account'
import { sampleAccount, sampleProfile, type Profile } from './model'

const blank: Profile = { first: '', last: '', email: '', code: '+1', phone: '', notes: '' }

function Details({
  profile,
  set,
  errors,
  emailOnly = false,
}: {
  profile: Profile
  set: (p: Profile) => void
  errors: Errors
  emailOnly?: boolean
}) {
  function bind(name: keyof Profile) {
    return {
      name,
      value: profile[name],
      set: (value: string) => set({ ...profile, [name]: value }),
      errors,
      required: true,
    }
  }
  return (
    <>
      {!emailOnly && (
        <div className="pair">
          <Field {...bind('first')} label="First name" />
          <Field {...bind('last')} label="Last name" />
        </div>
      )}
      <Field
        {...bind('email')}
        label="Email"
        type="email"
        placeholder="alex@example.com"
        autoComplete="off"
      />
      {!emailOnly && (
        <div className="phone-pair">
          <Field {...bind('code')} label="Country code" type="tel" />
          <Field {...bind('phone')} label="Phone" type="tel" />
        </div>
      )}
    </>
  )
}

export function Settings({ profile }: { profile: Profile }) {
  const { update } = useAccount()
  const [draft, set] = useState(profile)
  const { errors, onInput, check } = useErrors()
  const [saved, show] = useState(false)
  return (
    <form
      className="account-form"
      noValidate
      onInput={(e) => {
        onInput(e)
        show(false)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        if (check(travellerErrors({ ...initialTrip, ...draft }))) {
          update({ profile: draft })
          show(true)
        }
      }}
    >
      <h2>Personal details</h2>
      <Details profile={draft} set={set} errors={errors} />
      <Field
        name="notes"
        label="Ride preferences"
        value={draft.notes}
        set={(notes) => set({ ...draft, notes })}
        errors={errors}
        multiline
        placeholder="Quiet ride, preferred temperature or other requests"
      />
      <p className="small">Choose “Use my details” at checkout to include these preferences.</p>
      <div className="actions">
        <button className="btn">Save changes</button>
        {saved && <span role="status">Profile updated</span>}
      </div>
    </form>
  )
}

const samplePassword = 'Highline1'
export function Access({ page }: { page: string }) {
  const create = page === 'create'
  const forgot = page === 'forgot'
  const signIn = !create && !forgot
  const { enter } = useAccount()
  const [profile, set] = useState(blank)
  const [password, setPassword] = useState('')
  const [visible, reveal] = useState(false)
  const [remember, toggle] = useState(false)
  const [confirmed, confirm] = useState(false)
  const { errors, onInput, check } = useErrors()
  const valid = password.length >= 8 && /[a-z]/i.test(password) && /\d/.test(password)
  const strong = valid && password.length >= 12 && /[^a-z0-9]/i.test(password)
  const level = !password ? 0 : strong ? 3 : valid ? 2 : 1
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const next = create
      ? travellerErrors({ ...initialTrip, ...profile })
      : contactErrors(profile, true)
    if (create && !valid)
      next.password = 'Use at least 8 characters including a letter and a number.'
    if (signIn) {
      if (!next.email && profile.email.trim().toLowerCase() !== sampleProfile.email)
        next.email = 'Use alex@example.com for the sample account.'
      if (password !== samplePassword) next.password = 'Use the sample password Highline1.'
    }
    if (!check(next)) return
    if (forgot) confirm(true)
    else if (create) enter({ profile, places: [], rides: [] })
    else enter(sampleAccount(), remember)
  }
  return (
    <div className="access">
      <div className="access-scene dark">
        <Photo id={create ? 'stitch' : forgot?'cabin':'headlamp'} eager />
        <div>
          <p className="kicker">Highline Luxury Car Service</p>
          <p>
            Your journeys,
            <br /> in one place.
          </p>
        </div>
      </div>
      <div className="access-panel">
        <p className="kicker">Passenger account</p>
        {confirmed ? (
          <div role="status">
            <h1>Reset link preview</h1>
            <p>
              The reset link would go to <strong>{profile.email}</strong>. No email was sent.
            </p>
            <button className="text-link" onClick={() => confirm(false)}>
              Change email
            </button>
          </div>
        ) : (
          <>
            <h1>{create ? 'Create account' : forgot ? 'Reset password' : 'Welcome back'}</h1>
            {forgot && <p>Enter your account email to preview the reset request.</p>}
            <form
              className="account-form"
              noValidate
              autoComplete="off"
              onInput={onInput}
              onSubmit={submit}
            >
              {create && (
                <p className="small">
                  Use fictional details for this session. Passwords are never saved.
                </p>
              )}
              <Details profile={profile} set={set} errors={errors} emailOnly={!create} />
              {!forgot && (
                <Field
                  name="password"
                  label="Password"
                  type={visible ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  set={setPassword}
                  errors={errors}
                  required
                >
                  <button
                    className="show-password"
                    type="button"
                    onClick={() => reveal(!visible)}
                    aria-label={visible ? 'Hide password' : 'Show password'}
                  >
                    {visible ? <EyeOff /> : <Eye />}
                  </button>
                </Field>
              )}
              {create && (
                <div className="strength small" role="status">
                  <div>
                    {[1, 2, 3].map((i) => (
                      <span className={level >= i ? 'filled' : ''} key={i} />
                    ))}
                  </div>
                  {
                    [
                      'At least 8 characters with a letter and a number',
                      'Weak · Include 8 characters, a letter and a number',
                      'Good · Try 12 characters and a symbol',
                      'Strong password',
                    ][level]
                  }
                </div>
              )}
              {signIn && (
                <div className="access-options">
                  <label>
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => toggle(e.target.checked)}
                    />
                    <Check />
                    Remember me
                  </label>
                  <Link to="/account/forgot">Forgot password?</Link>
                </div>
              )}
              <button className="btn">
                {create ? 'Create account' : forgot ? 'Preview reset link' : 'Sign in'}{' '}
                <ArrowRight />
              </button>
              {signIn && (
                <div className="sample-login">
                  <button type="button" onClick={() => enter(sampleAccount(), remember)}>
                    <UserRound />
                    Use sample account
                  </button>
                  <p className="small">
                    {sampleProfile.email} · {samplePassword}
                  </p>
                </div>
              )}
            </form>
          </>
        )}
        <div className="access-links">
          {signIn ? (
            <>
              New to Highline? <Link to="/account/create">Create account</Link>
            </>
          ) : (
            <Link to="/account/sign-in">Back to sign in</Link>
          )}
          <Link to="/reservation">
            Book as a guest <ArrowRight />
          </Link>
        </div>
      </div>
    </div>
  )
}
