import * as React from "react"
import { Link, NavLink, Outlet, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Trash2, Calendar, GitBranch, Users } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { projectsApi } from "@/services/api/endpoints"
import { DEMO_PROJECTS } from "@/services/demoData"
import { formatDate } from "@/utils/formatters"
import { canManageProject } from "@/utils/permissions"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StatusBadge } from "@/components/common/StatusBadge"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"
import { ConfirmDialog } from "@/components/modals/ConfirmDialog"

export function ProjectWorkspaceLayout() {
  const { id } = useParams()
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [project, setProject] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [deleting, setDeleting] = React.useState(false)

  const loadProject = React.useCallback(async () => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      const found = DEMO_PROJECTS.find((p) => p.id === id) || DEMO_PROJECTS[0]
      setProject(found)
      setLoading(false)
      return
    }
    try {
      const data = await projectsApi.get(id)
      setProject(data)
    } catch (err) {
      setError(err?.message || "Failed to load project workspace.")
    } finally {
      setLoading(false)
    }
  }, [id, isDemoMode])

  React.useEffect(() => {
    loadProject()
  }, [loadProject])

  const handleDeleteProject = async () => {
    setDeleting(true)
    try {
      if (!isDemoMode) {
        await projectsApi.delete(id)
      }
      toast({ variant: "success", title: "Project deleted" })
      navigate("/projects", { replace: true })
    } catch (err) {
      toast({ variant: "error", title: "Delete failed", description: err?.message })
    } finally {
      setDeleting(false)
      setDeleteOpen(false)
    }
  }

  if (loading) return <PageLoadingSkeleton />
  if (error) return <ErrorState message={error} onRetry={loadProject} />
  if (!project) return <ErrorState message="Project not found." />

  const tabs = [
    { label: "Overview", to: `/projects/${id}`, end: true },
    { label: "Tasks", to: `/projects/${id}/tasks` },
    { label: "Repository", to: `/projects/${id}/repository` },
    { label: "Collaboration", to: `/projects/${id}/analytics` },
    { label: "Anomalies", to: `/projects/${id}/anomalies` },
    { label: "Reports", to: `/projects/${id}/reports` },
  ]

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="size-3.5" />
          All Projects
        </Link>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
                {project.title}
              </h1>
              <StatusBadge status={project.status} />
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              {project.team_name || "Team"} • Start: {formatDate(project.start_date)} • Deadline:{" "}
              {formatDate(project.deadline)}
            </p>
          </div>

          {(!user?.role || canManageProject(user.role)) && (
            <Button
              variant="outline"
              size="sm"
              className="w-full bg-white text-red-600 hover:bg-red-50 hover:text-red-700 sm:w-auto"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-3.5" />
              Delete Project
            </Button>
          )}
        </div>

        <nav
          aria-label="Project workspace sections"
          className="mt-5 flex gap-1 overflow-x-auto border-b border-neutral-200 pb-px"
        >
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  "shrink-0 border-b-2 px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors sm:px-3.5",
                  isActive
                    ? "border-neutral-900 text-neutral-900"
                    : "border-transparent text-neutral-500 hover:text-neutral-900"
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <Outlet context={{ project, reloadProject: loadProject }} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete Project"
        description={`Are you sure you want to permanently delete "${project.title}"? This action cannot be undone.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={handleDeleteProject}
      />
    </div>
  )
}

export function ProjectOverviewTab() {
  // Consumes outlet context from ProjectWorkspaceLayout
  return <ProjectOverviewContent />
}

import { useOutletContext } from "react-router-dom"

function ProjectOverviewContent() {
  const { project } = useOutletContext()

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Project Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm leading-relaxed text-neutral-700">
              {project.description || "No project description provided."}
            </p>
            <div>
              <p className="mb-2 text-xs font-medium text-neutral-500">Technology Stack</p>
              <div className="flex flex-wrap gap-1.5">
                {(project.tech_stack || []).length > 0 ? (
                  project.tech_stack.map((tech) => (
                    <Badge key={tech} variant="outline">
                      {tech}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-neutral-400">Not specified</span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                Submission Deadline
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-semibold text-neutral-900">
                {formatDate(project.deadline)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <GitBranch className="size-3.5" />
                Repository Status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StatusBadge
                status={
                  project.repository_status && project.repository_status !== "unconnected"
                    ? project.repository_status
                    : "pending"
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-1.5">
                <Users className="size-3.5" />
                Task Progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-semibold text-neutral-900 tabular-nums">
                {project.progress ?? 0}% completed
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Navigate to project modules</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button variant="outline" className="w-full justify-start bg-white" asChild>
            <Link to={`/projects/${project.id}/tasks`}>Manage Project Tasks</Link>
          </Button>
          <Button variant="outline" className="w-full justify-start bg-white" asChild>
            <Link to={`/projects/${project.id}/repository`}>
              {project.repository_id ? "View Connected Repository" : "Connect GitHub Repository"}
            </Link>
          </Button>
          <Button variant="outline" className="w-full justify-start bg-white" asChild>
            <Link to={`/projects/${project.id}/analytics`}>Collaboration Insights</Link>
          </Button>
          <Button variant="outline" className="w-full justify-start bg-white" asChild>
            <Link to={`/projects/${project.id}/anomalies`}>Review Anomaly Findings</Link>
          </Button>
          <Button variant="outline" className="w-full justify-start bg-white" asChild>
            <Link to={`/projects/${project.id}/reports`}>Generate Project Report</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
