import * as React from "react"
import { authApi } from "@/services/api/endpoints"
import { setCsrfToken, setUnauthorizedHandler } from "@/services/api/client"
import { useDemoMode } from "@/context/DemoModeContext"
import { DEMO_USER } from "@/services/demoData"

const AuthContext = React.createContext(null)

export function AuthProvider({ children }) {
  const { isDemoMode, disableDemoMode } = useDemoMode()
  const [user, setUser] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [authError, setAuthError] = React.useState(null)

  const fetchSession = React.useCallback(async () => {
    if (isDemoMode) {
      setCsrfToken(null)
      setUser(DEMO_USER)
      setAuthError(null)
      setLoading(false)
      return DEMO_USER
    }

    setLoading(true)
    setAuthError(null)
    try {
      const me = await authApi.getMe()
      const { csrf, ...userData } = me
      setCsrfToken(csrf)
      setUser(userData)
      return userData
    } catch (err) {
      setCsrfToken(null)
      setUser(null)
      if (!err?.isUnauthorized) {
        setAuthError(err?.message || "Unable to verify session.")
      }
      return null
    } finally {
      setLoading(false)
    }
  }, [isDemoMode])

  React.useEffect(() => {
    fetchSession()
  }, [fetchSession])

  React.useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!isDemoMode) {
        setCsrfToken(null)
        setUser(null)
      }
    })
    return () => setUnauthorizedHandler(null)
  }, [isDemoMode])

  const logout = React.useCallback(async () => {
    if (isDemoMode) {
      disableDemoMode()
      setCsrfToken(null)
      setUser(null)
      return
    }
    try {
      await authApi.logout()
    } finally {
      setCsrfToken(null)
      setUser(null)
    }
  }, [isDemoMode, disableDemoMode])

  const updateUser = React.useCallback((partial) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev))
  }, [])

  const value = React.useMemo(
    () => ({
      user,
      loading,
      authError,
      isAuthenticated: Boolean(user),
      refreshSession: fetchSession,
      logout,
      updateUser,
    }),
    [user, loading, authError, fetchSession, logout, updateUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = React.useContext(AuthContext)
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return ctx
}
