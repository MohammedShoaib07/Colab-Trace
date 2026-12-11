import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { ToastProvider } from "@/context/ToastContext"
import { DemoModeProvider } from "@/context/DemoModeContext"
import { AuthProvider } from "@/context/AuthContext"
import { ProtectedRoute } from "@/components/common/ProtectedRoute"
import { AppLayout } from "@/layouts/AppLayout"
import { LandingPage } from "@/pages/landing/LandingPage"
import { LoginPage } from "@/pages/auth/LoginPage"
import { AuthCallbackPage } from "@/pages/auth/AuthCallbackPage"
import { OnboardingPage } from "@/pages/onboarding/OnboardingPage"
import { DashboardPage } from "@/pages/dashboard/DashboardPage"
import { TeamsPage } from "@/pages/teams/TeamsPage"
import { TeamDetailPage } from "@/pages/teams/TeamDetailPage"
import { ProjectsPage } from "@/pages/projects/ProjectsPage"
import {
  ProjectOverviewTab,
  ProjectWorkspaceLayout,
} from "@/pages/projects/ProjectWorkspacePage"
import { RepositoryPage } from "@/pages/repositories/RepositoryPage"
import { TasksPage } from "@/pages/tasks/TasksPage"
import { AnalyticsPage } from "@/pages/analytics/AnalyticsPage"
import { AnomaliesPage } from "@/pages/anomalies/AnomaliesPage"
import { ReportsPage } from "@/pages/reports/ReportsPage"
import { NotificationsPage } from "@/pages/notifications/NotificationsPage"
import { SettingsPage } from "@/pages/settings/SettingsPage"

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <DemoModeProvider>
          <AuthProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />

              {/* Onboarding */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute>
                    <OnboardingPage />
                  </ProtectedRoute>
                }
              />

              {/* Authenticated Application Shell */}
              <Route
                element={
                  <ProtectedRoute requireOnboarding>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/teams" element={<TeamsPage />} />
                <Route path="/teams/:id" element={<TeamDetailPage />} />

                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:id" element={<ProjectWorkspaceLayout />}>
                  <Route index element={<ProjectOverviewTab />} />
                  <Route path="repository" element={<RepositoryPage />} />
                  <Route path="tasks" element={<TasksPage />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="anomalies" element={<AnomaliesPage />} />
                  <Route path="reports" element={<ReportsPage />} />
                </Route>

                <Route path="/repositories" element={<RepositoryPage />} />
                <Route path="/tasks" element={<TasksPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/anomalies" element={<AnomaliesPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </DemoModeProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
