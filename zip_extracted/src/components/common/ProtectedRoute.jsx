import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "@/context/AuthContext"
import { Logo } from "@/components/common/Logo"

export function ProtectedRoute({ children, requireOnboarding = false }) {
  const { user, loading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white">
        <Logo />
        <p className="mt-3 text-xs text-neutral-500">Verifying your session...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (requireOnboarding && user && user.onboarded === false && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />
  }

  return children
}
