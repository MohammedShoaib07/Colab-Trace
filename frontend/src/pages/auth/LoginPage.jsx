import * as React from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { AlertCircle, ShieldCheck, ArrowLeft, Info } from "lucide-react"
import { GithubIcon } from "@/components/common/GithubIcon"
import { authApi } from "@/services/api/endpoints"
import { getApiBaseUrl } from "@/services/api/client"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { Logo } from "@/components/common/Logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function LoginPage() {
  const { isAuthenticated, authError } = useAuth()
  const { enableDemoMode } = useDemoMode()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [redirecting, setRedirecting] = React.useState(false)
  const [localError, setLocalError] = React.useState("")

  const urlError = searchParams.get("error")
  const apiBaseUrl = getApiBaseUrl()

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleGithubLogin = () => {
    setLocalError("")
    if (!apiBaseUrl) {
      setLocalError(
        "Backend API URL (VITE_API_URL) is not configured. Configure the backend server and GitHub OAuth credentials to sign in."
      )
      return
    }
    setRedirecting(true)
    window.location.href = authApi.getGithubLoginUrl()
  }

  const handleDemoPreview = () => {
    enableDemoMode()
    navigate("/dashboard")
  }

  const displayedError = urlError || localError || authError

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-page px-4 py-6 sm:py-8">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="size-3.5" />
          Back to home
        </Link>

        <Card className="bg-white">
          <CardHeader className="space-y-3 text-center">
            <div className="flex justify-center">
              <Logo size="lg" />
            </div>
            <div>
              <CardTitle className="text-xl">Sign in to CollabTrace</CardTitle>
              <CardDescription className="mt-1.5 text-xs leading-relaxed">
                Understand Teamwork. Detect Patterns. Improve Collaboration.
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {displayedError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-red-800"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
                <div>
                  <p className="font-medium">Authentication Notice</p>
                  <p className="mt-0.5 leading-relaxed">{displayedError}</p>
                </div>
              </div>
            )}

            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={handleGithubLogin}
              disabled={redirecting}
            >
              <GithubIcon className="size-4" />
              {redirecting ? "Redirecting to GitHub..." : "Continue with GitHub"}
            </Button>

            <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 text-xs text-neutral-600 space-y-2">
              <div className="flex items-center gap-2 font-medium text-neutral-900">
                <ShieldCheck className="size-4 text-neutral-700" />
                How authentication works
              </div>
              <p className="leading-relaxed">
                CollabTrace uses backend-managed GitHub OAuth with secure HttpOnly cookie sessions. Only basic profile and email permissions (<code className="rounded bg-neutral-200/60 px-1 py-0.5 text-[11px]">read:user</code>, <code className="rounded bg-neutral-200/60 px-1 py-0.5 text-[11px]">user:email</code>) are requested for sign-in.
              </p>
              <p className="leading-relaxed">
                Repository access is authorized separately when a team leader connects a project repository.
              </p>
            </div>

            {!apiBaseUrl && (
              <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                <p className="font-medium">Backend Setup Required</p>
                <p className="mt-1 leading-relaxed">
                  Set <code className="rounded bg-amber-100 px-1">VITE_API_URL</code> in your environment to connect to the FastAPI backend.
                </p>
              </div>
            )}

            <div className="border-t border-neutral-200 pt-4">
              <div className="flex items-start gap-2 rounded-lg bg-neutral-50 p-3 text-xs text-neutral-600">
                <Info className="mt-0.5 size-3.5 shrink-0 text-neutral-500" />
                <div className="flex-1">
                  <p>
                    Want to inspect the interface without a live backend? You can open the clearly labeled sample dataset.
                  </p>
                  <button
                    type="button"
                    onClick={handleDemoPreview}
                    className="mt-1.5 font-medium text-neutral-900 underline underline-offset-4 hover:text-neutral-700 cursor-pointer"
                  >
                    Open Demonstration Mode
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-[11px] text-neutral-500">
              <Dialog>
                <DialogTrigger asChild>
                  <button type="button" className="hover:text-neutral-900 underline-offset-4 hover:underline cursor-pointer">
                    Terms of Use
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>CollabTrace Terms of Use</DialogTitle>
                    <DialogDescription>
                      CollabTrace is designed for collaborative project management and educational or engineering teamwork review. Automated pattern findings are informational and require human review.
                    </DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
              <span>•</span>
              <Dialog>
                <DialogTrigger asChild>
                  <button type="button" className="hover:text-neutral-900 underline-offset-4 hover:underline cursor-pointer">
                    Privacy Policy
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>CollabTrace Privacy & Data Handling</DialogTitle>
                    <DialogDescription>
                      Session cookies are HttpOnly and managed by the backend. Access tokens are never stored in browser localStorage. Members may view findings about their own recorded activity and provide context.
                    </DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
