import * as React from "react"

const STORAGE_KEY = "collabtrace_demo_mode"
const DemoModeContext = React.createContext(null)

export function DemoModeProvider({ children }) {
  const [isDemoMode, setIsDemoMode] = React.useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY) === "true"
    } catch {
      return false
    }
  })

  const enableDemoMode = React.useCallback(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "true")
    } catch {
      // Ignore storage errors in restricted environments
    }
    setIsDemoMode(true)
  }, [])

  const disableDemoMode = React.useCallback(() => {
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    setIsDemoMode(false)
  }, [])

  const value = React.useMemo(
    () => ({
      isDemoMode,
      enableDemoMode,
      disableDemoMode,
    }),
    [isDemoMode, enableDemoMode, disableDemoMode]
  )

  return (
    <DemoModeContext.Provider value={value}>{children}</DemoModeContext.Provider>
  )
}

export function useDemoMode() {
  const ctx = React.useContext(DemoModeContext)
  if (!ctx) {
    throw new Error("useDemoMode must be used within a DemoModeProvider")
  }
  return ctx
}
