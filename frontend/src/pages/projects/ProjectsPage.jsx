import * as React from "react"
import { Link, useSearchParams } from "react-router-dom"
import { FolderKanban, Plus, LayoutGrid, List, ArrowRight } from "lucide-react"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { projectsApi, teamsApi } from "@/services/api/endpoints"
import { DEMO_PROJECTS, DEMO_TEAMS } from "@/services/demoData"
import { formatDate } from "@/utils/formatters"
import { canManageProject } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { SearchInput } from "@/components/common/SearchInput"
import { StatusBadge } from "@/components/common/StatusBadge"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"

export function ProjectsPage() {
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()
  const [searchParams] = useSearchParams()

  const [projects, setProjects] = React.useState([])
  const [teams, setTeams] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")

  const [viewMode, setViewMode] = React.useState("list")
  const [search, setSearch] = React.useState(searchParams.get("q") || "")
  const [statusFilter, setStatusFilter] = React.useState("all")
  const [sortBy, setSortBy] = React.useState("deadline")

  const [createOpen, setCreateOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [form, setForm] = React.useState({
    title: "",
    description: "",
    tech_stack: "",
    start_date: "",
    deadline: "",
    team_id: "",
    status: "planning",
  })

  const loadData = React.useCallback(async () => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      setTeams(DEMO_TEAMS)
      setForm((prev) => ({ ...prev, team_id: prev.team_id || DEMO_TEAMS[0]?.id || "" }))
      setLoading(false)
      return
    }
    try {
      const [projRes, teamRes] = await Promise.all([projectsApi.list(), teamsApi.list()])
      const projList = Array.isArray(projRes) ? projRes : projRes?.items || []
      const teamList = Array.isArray(teamRes) ? teamRes : teamRes?.items || []
      setProjects(projList)
      setTeams(teamList)
      if (teamList.length > 0) {
        setForm((prev) => ({ ...prev, team_id: prev.team_id || String(teamList[0].id) }))
      }
    } catch (err) {
      setError(err?.message || "Failed to load projects.")
    } finally {
      setLoading(false)
    }
  }, [isDemoMode])

  React.useEffect(() => {
    loadData()
  }, [loadData])

  const filteredProjects = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = projects.filter((p) => {
      const matchesQuery =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.team_name?.toLowerCase().includes(q)
      const matchesStatus =
        statusFilter === "all" ||
        String(p.status || "").toLowerCase() === statusFilter
      return matchesQuery && matchesStatus
    })

    return [...list].sort((a, b) => {
      if (sortBy === "title") return (a.title || "").localeCompare(b.title || "")
      if (sortBy === "status") return (a.status || "").localeCompare(b.status || "")
      return new Date(a.deadline || 0).getTime() - new Date(b.deadline || 0).getTime()
    })
  }, [projects, search, statusFilter, sortBy])

  const handleCreateProject = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSubmitting(true)
    const techArray = form.tech_stack
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    try {
      if (isDemoMode) {
        const team = teams.find((t) => String(t.id) === String(form.team_id))
        const created = {
          id: `proj-${Date.now()}`,
          title: form.title.trim(),
          description: form.description.trim(),
          tech_stack: techArray,
          start_date: form.start_date,
          deadline: form.deadline,
          team_id: form.team_id,
          team_name: team?.name || "Team",
          status: form.status,
          progress: 0,
          repository_id: null,
          repository_status: "unconnected",
        }
        setProjects((prev) => [created, ...prev])
      } else {
        const created = await projectsApi.create({
          title: form.title.trim(),
          description: form.description.trim(),
          tech_stack: techArray,
          start_date: form.start_date || null,
          deadline: form.deadline || null,
          team_id: form.team_id,
          status: form.status,
        })
        setProjects((prev) => [created, ...prev])
      }
      toast({ variant: "success", title: "Project created" })
      setForm({
        title: "",
        description: "",
        tech_stack: "",
        start_date: "",
        deadline: "",
        team_id: teams[0]?.id ? String(teams[0].id) : "",
        status: "planning",
      })
      setCreateOpen(false)
    } catch (err) {
      toast({
        variant: "error",
        title: "Failed to create project",
        description: err?.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoadingSkeleton />

  const allowCreate = teams.some((team) => canManageProject(team.role))

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">Projects</h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Each project has its own workspace for tasks, GitHub repository tracking, analytics, and reports.
          </p>
        </div>
        {allowCreate && (
          <Button size="sm" className="w-full sm:w-auto" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" />
            Create Project
          </Button>
        )}
      </div>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {/* Filter & View Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search projects..."
            className="w-full sm:w-64"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="min-w-[8.5rem] flex-1 bg-white sm:w-40 sm:flex-none">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="planning">Planning</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="under_review">Under Review</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="min-w-[8.5rem] flex-1 bg-white sm:w-40 sm:flex-none">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="deadline">Sort: Deadline</SelectItem>
              <SelectItem value="title">Sort: Title</SelectItem>
              <SelectItem value="status">Sort: Status</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center self-end rounded-lg border border-neutral-200 bg-white p-0.5 sm:self-auto">
          <Button
            size="icon-xs"
            variant={viewMode === "list" ? "secondary" : "ghost"}
            onClick={() => setViewMode("list")}
            aria-label="List view"
          >
            <List className="size-3.5" />
          </Button>
          <Button
            size="icon-xs"
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
          >
            <LayoutGrid className="size-3.5" />
          </Button>
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={projects.length === 0 ? "No projects yet" : "No matching projects"}
          description={
            projects.length === 0
              ? "Create your first project inside a team to start managing tasks and connecting repositories."
              : "Adjust your search or status filter to see more projects."
          }
          actionLabel={allowCreate ? "Create Project" : undefined}
          onAction={allowCreate ? () => setCreateOpen(true) : undefined}
        />
      ) : viewMode === "list" ? (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>Tech Stack</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Repository</TableHead>
                  <TableHead className="text-right">Workspace</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProjects.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link
                        to={`/projects/${p.id}`}
                        className="font-medium text-neutral-900 hover:underline"
                      >
                        {p.title}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600">
                      {p.team_name || "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(p.tech_stack || []).slice(0, 3).map((tech) => (
                          <Badge key={tech} variant="outline" className="text-[10px]">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={p.status} />
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600 whitespace-nowrap">
                      {formatDate(p.deadline)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={
                          p.repository_status && p.repository_status !== "unconnected"
                            ? p.repository_status
                            : "pending"
                        }
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="xs" asChild>
                        <Link to={`/projects/${p.id}`}>
                          Open
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={p.status} />
                  <span className="text-[11px] text-neutral-500">
                    Due {formatDate(p.deadline)}
                  </span>
                </div>
                <CardTitle className="mt-2 text-base">
                  <Link to={`/projects/${p.id}`} className="hover:underline">
                    {p.title}
                  </Link>
                </CardTitle>
                <CardDescription className="line-clamp-2">{p.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 border-t border-neutral-100 pt-4">
                <div className="flex flex-wrap gap-1">
                  {(p.tech_stack || []).map((tech) => (
                    <Badge key={tech} variant="outline" className="text-[10px]">
                      {tech}
                    </Badge>
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs text-neutral-600">
                  <span>{p.team_name || "Team"}</span>
                  <Button variant="ghost" size="xs" asChild>
                    <Link to={`/projects/${p.id}`}>
                      Open Workspace
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Project Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>
              Set up a dedicated workspace for your team's repository, tasks, and collaboration analysis.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateProject} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="proj-title">Project Title</Label>
              <Input
                id="proj-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Smart Attendance Telemetry"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="proj-team">Team</Label>
                <Select
                  value={String(form.team_id)}
                  onValueChange={(val) => setForm({ ...form, team_id: val })}
                >
                  <SelectTrigger id="proj-team">
                    <SelectValue placeholder="Select team" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="proj-status">Initial Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(val) => setForm({ ...form, status: val })}
                >
                  <SelectTrigger id="proj-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="planning">Planning</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="under_review">Under Review</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proj-stack">Technology Stack (comma-separated)</Label>
              <Input
                id="proj-stack"
                value={form.tech_stack}
                onChange={(e) => setForm({ ...form, tech_stack: e.target.value })}
                placeholder="React, FastAPI, SQLite, Tailwind"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="proj-start">Start Date</Label>
                <Input
                  id="proj-start"
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="proj-deadline">Submission Deadline</Label>
                <Input
                  id="proj-deadline"
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proj-desc">Description</Label>
              <Textarea
                id="proj-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Project scope, objectives, and deliverables..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
