import * as React from "react"
import { Link } from "react-router-dom"
import {
  FolderKanban,
  CheckSquare,
  GitBranch,
  AlertTriangle,
  ArrowRight,
  Clock,
  Plus,
} from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { projectsApi, tasksApi, analyticsApi, anomaliesApi } from "@/services/api/endpoints"
import {
  DEMO_PROJECTS,
  DEMO_TASKS,
  DEMO_ANALYTICS,
  DEMO_ANOMALIES,
  DEMO_REPOSITORY,
} from "@/services/demoData"
import { formatDate, formatRelativeTime } from "@/utils/formatters"
import { canManageProject } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StatusBadge } from "@/components/common/StatusBadge"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"
import { ChartCard, NeutralBarChart } from "@/components/charts/NeutralCharts"

export function DashboardPage() {
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()

  const [loading, setLoading] = React.useState(true)
  const [nowMs] = React.useState(() => Date.now())
  const [error, setError] = React.useState("")
  const [projects, setProjects] = React.useState([])
  const [tasks, setTasks] = React.useState([])
  const [anomalies, setAnomalies] = React.useState([])
  const [weeklyActivity, setWeeklyActivity] = React.useState([])
  const [recentActivity, setRecentActivity] = React.useState([])

  const loadDashboard = React.useCallback(async () => {
    setLoading(true)
    setError("")

    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      setTasks(DEMO_TASKS)
      setAnomalies(DEMO_ANOMALIES)
      setWeeklyActivity(DEMO_ANALYTICS.weekly_activity)
      setRecentActivity([
        ...DEMO_REPOSITORY.commits.slice(0, 3).map((c) => ({
          id: c.sha,
          type: "Commit",
          title: c.message,
          actor: c.author,
          timestamp: c.timestamp,
          link: "/projects/proj-1/repository",
        })),
        ...DEMO_REPOSITORY.pull_requests.slice(0, 2).map((pr) => ({
          id: `pr-${pr.number}`,
          type: "Pull Request",
          title: `#${pr.number} ${pr.title}`,
          actor: pr.author,
          timestamp: pr.created_at,
          link: "/projects/proj-1/repository",
        })),
      ])
      setLoading(false)
      return
    }

    try {
      const [projRes, taskRes] = await Promise.all([
        projectsApi.list(),
        tasksApi.list(),
      ])

      const projectList = Array.isArray(projRes) ? projRes : projRes?.items || []
      const taskList = Array.isArray(taskRes) ? taskRes : taskRes?.items || []
      setProjects(projectList)
      setTasks(taskList)

      if (projectList.length > 0) {
        const primaryId = projectList[0].id
        const [anomRes, actRes] = await Promise.allSettled([
          anomaliesApi.listByProject(primaryId),
          analyticsApi.getActivity(primaryId),
        ])

        if (anomRes.status === "fulfilled") {
          const list = Array.isArray(anomRes.value)
            ? anomRes.value
            : anomRes.value?.items || []
          setAnomalies(list)
        }
        if (actRes.status === "fulfilled") {
          const val = actRes.value
          setWeeklyActivity(Array.isArray(val?.weekly) ? val.weekly : [])
          setRecentActivity(Array.isArray(val?.recent) ? val.recent : [])
        }
      } else {
        setAnomalies([])
        setWeeklyActivity([])
        setRecentActivity([])
      }
    } catch (err) {
      setError(err?.message || "Failed to load workspace dashboard.")
    } finally {
      setLoading(false)
    }
  }, [isDemoMode])

  React.useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  if (loading) {
    return <PageLoadingSkeleton />
  }

  const openTasks = tasks.filter((t) => t.status !== "completed")
  const connectedRepos = projects.filter((p) => p.repository_id || p.repository_name).length
  const pendingAnomalies = anomalies.filter(
    (a) => a.status === "new" || a.status === "under_review"
  )

  const attentionItems = []
  projects.forEach((p) => {
    if (p.repository_status === "failed") {
      attentionItems.push({
        id: `sync-${p.id}`,
        label: `Repository sync failed for ${p.title}`,
        meta: "Verify repository access or retry synchronization",
        to: `/projects/${p.id}/repository`,
      })
    }
  })
  openTasks.slice(0, 3).forEach((t) => {
    if (t.deadline) {
      const daysLeft = Math.ceil(
        (new Date(t.deadline).getTime() - nowMs) / (1000 * 60 * 60 * 24)
      )
      if (daysLeft < 0) {
        attentionItems.push({
          id: `overdue-${t.id}`,
          label: `Overdue task: ${t.title}`,
          meta: `Due ${formatDate(t.deadline)}`,
          to: `/projects/${t.project_id}/tasks`,
        })
      } else if (daysLeft <= 7) {
        attentionItems.push({
          id: `due-${t.id}`,
          label: `Upcoming deadline: ${t.title}`,
          meta: `Due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
          to: `/projects/${t.project_id}/tasks`,
        })
      }
    }
  })
  pendingAnomalies.slice(0, 2).forEach((a) => {
    attentionItems.push({
      id: `anom-${a.id}`,
      label: `Finding awaiting review: ${a.category}`,
      meta: `${a.member_name} • ${a.project_title || "Project"}`,
      to: `/projects/${a.project_id}/anomalies`,
    })
  })

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Welcome back, {user?.full_name || user?.github_username || "Member"}
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            {user?.college ? `${user.college} • ` : ""}
            Here is the current status of your projects, tasks, and collaboration activity.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <Button variant="outline" size="sm" asChild className="w-full bg-white sm:w-auto">
            <Link to="/teams">Manage Teams</Link>
          </Button>
          {(!user?.role || canManageProject(user.role)) && (
            <Button size="sm" asChild className="w-full sm:w-auto">
              <Link to="/projects">
                <Plus className="size-3.5" />
                New Project
              </Link>
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadDashboard} />}

      {/* Compact Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Active Projects</CardDescription>
            <FolderKanban className="size-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
              {projects.length}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              {connectedRepos} with connected repository
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Open Tasks</CardDescription>
            <CheckSquare className="size-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
              {openTasks.length}
            </div>
            <p className="mt-1 text-xs text-neutral-500">
              {tasks.length - openTasks.length} completed across projects
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Connected Repositories</CardDescription>
            <GitBranch className="size-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
              {connectedRepos}
            </div>
            <p className="mt-1 text-xs text-neutral-500">GitHub REST API sync</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Findings Awaiting Review</CardDescription>
            <AlertTriangle className="size-4 text-neutral-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold text-neutral-900 tabular-nums">
              {pendingAnomalies.length}
            </div>
            <p className="mt-1 text-xs text-neutral-500">Evidence-based pattern checks</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* My Projects (2 cols) */}
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between gap-2 sm:items-center">
            <div>
              <CardTitle>My Projects</CardTitle>
              <CardDescription>Current workspaces, deadlines, and repository status.</CardDescription>
            </div>
            <Button variant="ghost" size="xs" asChild>
              <Link to="/projects">
                View all
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {projects.length === 0 ? (
              <div className="p-5 pt-0">
                <EmptyState
                  icon={FolderKanban}
                  title="No projects available"
                  description="Create a project inside one of your teams or ask your team leader to add you."
                  actionLabel="Go to Projects"
                  onAction={() => (window.location.href = "/projects")}
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Repository</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {projects.slice(0, 5).map((project) => (
                    <TableRow key={project.id}>
                      <TableCell>
                        <Link
                          to={`/projects/${project.id}`}
                          className="font-medium text-neutral-900 hover:underline"
                        >
                          {project.title}
                        </Link>
                        <p className="text-xs text-neutral-500">{project.team_name || "Team"}</p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={project.status} />
                      </TableCell>
                      <TableCell className="text-xs text-neutral-600 whitespace-nowrap">
                        {formatDate(project.deadline)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-neutral-100">
                            <div
                              className="h-full rounded-full bg-neutral-900"
                              style={{ width: `${project.progress ?? 0}%` }}
                            />
                          </div>
                          <span className="text-xs text-neutral-600 tabular-nums">
                            {project.progress ?? 0}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={
                            project.repository_status && project.repository_status !== "unconnected"
                              ? project.repository_status
                              : "pending"
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Attention Required (1 col) */}
        <Card>
          <CardHeader>
            <CardTitle>Attention Required</CardTitle>
            <CardDescription>Deadlines, sync alerts, and pending reviews.</CardDescription>
          </CardHeader>
          <CardContent>
            {attentionItems.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="Nothing urgent"
                description="No overdue tasks, sync failures, or pending anomaly reviews."
                className="py-8"
              />
            ) : (
              <div className="space-y-2.5">
                {attentionItems.map((item) => (
                  <Link
                    key={item.id}
                    to={item.to}
                    className="block rounded-lg border border-neutral-200 p-3 transition-colors hover:bg-neutral-50"
                  >
                    <p className="text-xs font-medium text-neutral-900">{item.label}</p>
                    <p className="mt-0.5 text-[11px] text-neutral-500">{item.meta}</p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Second Row: My Tasks + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 sm:items-center">
            <div>
              <CardTitle>My Tasks</CardTitle>
              <CardDescription>Tasks requiring your attention across projects.</CardDescription>
            </div>
            <Button variant="ghost" size="xs" asChild>
              <Link to="/tasks">
                Open Tasks
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            {tasks.length === 0 ? (
              <div className="p-5 pt-0">
                <EmptyState
                  icon={CheckSquare}
                  title="No tasks assigned"
                  description="Tasks created inside your project workspaces will appear here."
                  className="py-8"
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Deadline</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.slice(0, 5).map((task) => (
                    <TableRow key={task.id}>
                      <TableCell>
                        <Link
                          to={`/projects/${task.project_id}/tasks`}
                          className="font-medium text-neutral-900 hover:underline"
                        >
                          {task.title}
                        </Link>
                        <p className="text-xs text-neutral-500">
                          {task.assignee_name || "Unassigned"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.priority} />
                      </TableCell>
                      <TableCell className="text-xs text-neutral-600 whitespace-nowrap">
                        {formatDate(task.deadline)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 sm:items-center">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Recorded commits, pull requests, and task updates.</CardDescription>
            </div>
            <Button variant="ghost" size="xs" asChild>
              <Link to="/analytics">
                Collaboration Insights
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <EmptyState
                icon={GitBranch}
                title="No activity history yet"
                description="Connect a GitHub repository and synchronize it to see recorded team activity."
                className="py-8"
              />
            ) : (
              <div className="divide-y divide-neutral-100">
                {recentActivity.slice(0, 6).map((act) => (
                  <Link
                    key={act.id}
                    to={act.link || "/analytics"}
                    className="flex items-start justify-between gap-3 py-2.5 transition-colors hover:bg-neutral-50/70"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-neutral-900">{act.title}</p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {act.type} • {act.actor}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-neutral-400">
                      {formatRelativeTime(act.timestamp)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Collaboration Overview Chart */}
      <ChartCard
        title="Collaboration Overview"
        description="Weekly recorded repository and task activity across your primary workspace."
        period="Weekly"
        data={weeklyActivity}
        emptyMessage="Synchronize a project repository or complete tasks to view weekly collaboration trends."
      >
        <NeutralBarChart
          data={weeklyActivity}
          xKey="label"
          series={[
            { key: "commits", label: "Commits" },
            { key: "prs", label: "Pull Requests" },
            { key: "reviews", label: "Reviews" },
            { key: "tasks", label: "Tasks" },
          ]}
        />
      </ChartCard>
    </div>
  )
}
