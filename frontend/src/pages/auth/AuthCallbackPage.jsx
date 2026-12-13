import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { AlertCircle } from "lucide-react"
import { authApi } from "@/services/api/endpoints"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { Logo } from "@/components/common/Logo"
import { Button } from "@/components/ui/button"

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { refreshSession } = useAuth()
  const { enableDemoMode } = useDemoMode()
  const [error, setError] = React.useState("")

  React.useEffect(() => {
    let active = true
    async function completeAuth() {
      const errParam = searchParams.get("error")
      if (errParam) {
        if (active) setError(errParam)
        return
      }

      const code = searchParams.get("code")
      const state = searchParams.get("state")

      try {
        if (code) {
          await authApi.handleCallback({ code, state })
        }
        const user = await refreshSession()
        if (!active) return
        if (!user) {
          setError("Authentication did not establish a valid session.")
          return
        }
        if (user.onboarded === false) {
          navigate("/onboarding", { replace: true })
        } else {
          navigate("/dashboard", { replace: true })
        }
      } catch (err) {
        if (active) {
          setError(err?.message || "GitHub authentication callback failed.")
        }
      }
    }

    completeAuth()
    return () => {
      active = false
    }
  }, [searchParams, refreshSession, navigate])

  const handleDemoPreview = () => {
    enableDemoMode()
    navigate("/dashboard", { replace: true })
  }

  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-4">
        <div className="w-full max-w-md rounded-3xl border border-neutral-200 bg-surface p-6 text-center shadow-warm">
          <AlertCircle className="mx-auto size-8 text-red-600" />
          <h1 className="mt-3 text-base font-semibold text-neutral-900">Sign-in failed</h1>
          <p className="mt-1.5 text-xs text-neutral-600">{error}</p>
          <Button className="mt-5 w-full" onClick={handleDemoPreview}>
            Enter app in Demonstration Mode
          </Button>
          <p className="mt-2 text-[11px] text-neutral-500">
            Continues with sample data without a GitHub account.
          </p>
          <Button
            variant="outline"
            className="mt-3 w-full"
            onClick={() => navigate("/login", { replace: true })}
          >
            Return to Sign In
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-white px-4">
      <Logo />
      <p className="mt-3 text-xs text-neutral-500">Completing GitHub authentication...</p>
    </div>
  )
}
