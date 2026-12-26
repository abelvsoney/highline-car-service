import { createContext, useContext, useState, type ReactNode } from 'react'
import { type Account, sampleAccount } from './model'

type Session = {
  account: Account | null
  enter: (profile: Account, remember?: boolean) => void
  update: (patch: Partial<Account>) => void
  leave: () => void
}
const Context = createContext<Session | null>(null)
const key = 'highline.sample'
function restore() {
  try {
    return localStorage.getItem(key) === 'yes' ? sampleAccount() : null
  } catch {
    return null
  }
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(restore)
  // Only the choice to reopen the fictional sample can persist.
  function select(value: Account | null, remember = false) {
    setAccount(value)
    try {
      if (remember) localStorage.setItem(key, 'yes')
      else localStorage.removeItem(key)
    } catch {
      /* Private browsing can restrict storage. The session still works. */
    }
  }
  function update(patch: Partial<Account>) {
    setAccount((current) => current && { ...current, ...patch })
  }
  return (
    <Context.Provider value={{ account, enter: select, update, leave: () => select(null) }}>
      {children}
    </Context.Provider>
  )
}
export function useAccount() {
  const value = useContext(Context)
  if (!value) throw Error('Account provider required')
  return value
}
