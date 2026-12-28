import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { logout as apiLogout, setToken } from './utils/api'

const AuthContext = createContext(null)
const STORAGE_KEY = 'salesdash_auth'

// Read synchronously so a refresh doesn't flash the login page
function readSession(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved?.token && saved.user) {
      setToken(saved.token)
      return saved
    }
  } catch (e) { /* missing or damaged: treat as signed out */ }
  return null
}

export function AuthProvider({ children }){
  const [session, setSession] = useState(readSession)
  const [expired, setExpired] = useState(false)

  const value = useMemo(() => {
    function start(next, hasExpired = false){
      setToken(next?.token ?? null)
      setSession(next)
      setExpired(hasExpired)
      try {
        if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        else localStorage.removeItem(STORAGE_KEY)
      } catch (e) { /* storage unavailable: the session lasts until the page closes */ }
    }
    return {
      user: session?.user ?? null,
      expired,
      login: (token, user) => start({ token, user }),
      logout: () => {
        apiLogout().catch(() => {}) // only records the sign-out in the activity log
        start(null)
      },
      expire: () => start(null, true),
    }
  }, [session, expired])

  // Sent by utils/api when the server no longer accepts the token
  useEffect(() => {
    window.addEventListener('session-ended', value.expire)
    return () => window.removeEventListener('session-ended', value.expire)
  }, [value])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
