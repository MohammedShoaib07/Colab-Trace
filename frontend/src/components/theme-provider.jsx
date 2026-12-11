import * as React from "react"

const COLOR_SCHEME_QUERY = "(prefers-color-scheme: dark)"
const THEME_VALUES = ["dark", "light", "system"]

const ThemeProviderContext = React.createContext(undefined)

function isTheme(value) {
  if (value === null) {
    return false
  }
  return THEME_VALUES.includes(value)
}

function getSystemTheme() {
  if (window.matchMedia(COLOR_SCHEME_QUERY).matches) {
    return "dark"
  }
  return "light"
}

export function ThemeProvider({
  children,
  defaultTheme = "light",
  storageKey = "collabtrace-theme",
  ...props
}) {
  const [theme, setThemeState] = React.useState(() => {
    const storedTheme = localStorage.getItem(storageKey)
    if (isTheme(storedTheme)) {
      return storedTheme
    }
    return defaultTheme
  })

  const setTheme = React.useCallback(
    (nextTheme) => {
      localStorage.setItem(storageKey, nextTheme)
      setThemeState(nextTheme)
    },
    [storageKey]
  )

  const applyTheme = React.useCallback((nextTheme) => {
    const root = document.documentElement
    const resolvedTheme =
      nextTheme === "system" ? getSystemTheme() : nextTheme

    root.classList.remove("light", "dark")
    root.classList.add(resolvedTheme)
  }, [])

  React.useEffect(() => {
    applyTheme(theme)

    if (theme !== "system") {
      return undefined
    }

    const mediaQuery = window.matchMedia(COLOR_SCHEME_QUERY)
    const handleChange = () => {
      applyTheme("system")
    }

    mediaQuery.addEventListener("change", handleChange)
    return () => {
      mediaQuery.removeEventListener("change", handleChange)
    }
  }, [theme, applyTheme])

  const value = React.useMemo(
    () => ({
      theme,
      setTheme,
    }),
    [theme, setTheme]
  )

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}
