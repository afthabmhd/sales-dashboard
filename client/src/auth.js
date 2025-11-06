import React, { createContext, useContext, useEffect, useState } from 'react'

const AuthContext = createContext(null)

const STORAGE_KEY = 'salesdash_auth'

export function AuthProvider({ children }){
  // Read initial auth state synchronously to avoid a flash of unauthenticated UI on refresh
  const initial = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && parsed.token) return { token: parsed.token, user: parsed.user || null }
      }
    } catch (e) {
      // ignore
    }
    return { token: null, user: null }
  })()

  const [user, setUser] = useState(initial.user)
  const [token, setToken] = useState(initial.token)
  const [tokenValidated, setTokenValidated] = useState(false)

  // Validate token on mount - clear if invalid
  useEffect(() => {
    if (token && !tokenValidated) {
      fetch('/api/inventory', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => {
          if (res.status === 401) {
            console.warn('Stored token is invalid, clearing...')
            setToken(null)
            setUser(null)
          }
          setTokenValidated(true)
        })
        .catch(() => {
          setTokenValidated(true)
        })
    } else if (!token) {
      setTokenValidated(true)
    }
  }, [token, tokenValidated])

  useEffect(()=>{
    try{
      if (token) localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }))
      else localStorage.removeItem(STORAGE_KEY)
    }catch(e){ console.warn('Failed to persist auth', e) }
  },[token, user])

  function login(tokenValue, userObj){
    setToken(tokenValue)
    setUser(userObj)
  }

  function logout(){
    setToken(null)
    setUser(null)
  }

  // Return without JSX to avoid requiring a .jsx extension
  return React.createElement(AuthContext.Provider, { value: { user, token, login, logout } }, children)
}

export function useAuth(){
  return useContext(AuthContext)
}
