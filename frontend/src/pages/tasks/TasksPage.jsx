import * as React from "react"
import { useParams } from "react-router-dom"
import {
  CheckSquare,
  Plus,
  LayoutGrid,
  List,
  MessageSquare,
  Paperclip,
  History,
  Trash2,
} from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { projectsApi, tasksApi } from "@/services/api/endpoints"
import { DEMO_PROJECTS, DEMO_TASKS, DEMO_TEAMS } from "@/services/demoData"
import { formatDate, formatDateTime } from "@/utils/formatters"
import { canDeleteTask, canManageTasks } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SearchInput } from "@/components/common/SearchInput"
import { StatusBadge } from "@/components/common/StatusBadge"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"
import { ConfirmDialog } from "@/components/modals/ConfirmDialog"

const COLUMNS = [
  { id: "todo", label: "To Do" },
  { id: "in_progress", label: "In Progress" },
  { id: "review", label: "Review" },
  { id: "completed", label: "Completed" },
]

export function TasksPage() {
  const { id: routeProjectId } = useParams()
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [tasks, setTasks] = React.useState([])
  const [projects, setProjects] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")

  const [viewMode, setViewMode] = React.useState("kanban") // "kanban" | "list"
  const [scope, setScope] = React.useState("all") // "all" | "my"
  const [search, setSearch] = React.useState("")
  const [priorityFilter, setPriorityFilter] = React.useState("all")
  const [statusFilter, setStatusFilter] = React.useState("all")

  const [createOpen, setCreateOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [newTask, setNewTask] = React.useState({
    project_id: routeProjectId || "",
    title: "",
    description: "",
    assignee_name: "",
    priority: "medium",
    start_date: "",
    deadline: "",
    status: "todo",
  })

  const [selectedTask, setSelectedTask] = React.useState(null)
  const [commentText, setCommentText] = React.useState("")
  const [deliverableForm, setDeliverableForm] = React.useState({ title: "", url: "", type: "github_pr" })
  const [deleteTarget, setDeleteTarget] = React.useState(null)

  const loadTasks = React.useCallback(async () => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      setTasks(
        routeProjectId
          ? DEMO_TASKS.filter((t) => String(t.project_id) === String(routeProjectId))
          : DEMO_TASKS
      )
      setNewTask((prev) => ({
        ...prev,
        project_id: routeProjectId || prev.project_id || DEMO_PROJECTS[0]?.id || "",
      }))
      setLoading(false)
      return
    }
    try {
      const [taskRes, projRes] = await Promise.all([
        tasksApi.list(routeProjectId ? { project_id: routeProjectId } : undefined),
        projectsApi.list(),
      ])
      const taskList = Array.isArray(taskRes) ? taskRes : taskRes?.items || []
      const projList = Array.isArray(projRes) ? projRes : projRes?.items || []
      setTasks(taskList)
      setProjects(projList)
      setNewTask((prev) => ({
        ...prev,
        project_id: routeProjectId || prev.project_id || String(projList[0]?.id || ""),
      }))
    } catch (err) {
      setError(err?.message || "Failed to load tasks.")
    } finally {
      setLoading(false)
    }
  }, [routeProjectId, isDemoMode])

  React.useEffect(() => {
    loadTasks()
  }, [loadTasks])

  const filteredTasks = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return tasks.filter((t) => {
      const matchesScope =
        scope === "all" ||
        t.assignee_id === user?.id ||
        t.assignee_name &&
        user?.full_name &&
        t.assignee_name.toLowerCase() === user.full_name.toLowerCase()
      const matchesSearch =
        !q ||
        t.title?.toLowerCase().includes(q) ||
        t.assignee_name?.toLowerCase().includes(q)
      const matchesPriority = priorityFilter === "all" || t.priority === priorityFilter
      const matchesStatus = statusFilter === "all" || t.status === statusFilter
      return matchesScope && matchesSearch && matchesPriority && matchesStatus
    })
  }, [tasks, scope, search, priorityFilter, statusFilter, user])

  const handleCreateTask = async (e) => {
    e.preventDefault()
    if (!newTask.title.trim()) return
    setSubmitting(true)
    try {
      if (isDemoMode) {
        const created = {
          id: `task-${Date.now()}`,
          ...newTask,
          assignee_id: user?.id,
          assignee_name: newTask.assignee_name || user?.full_name || "Unassigned",
          comments: [],
          deliverables: [],
          history: [
            {
              id: `h-${Date.now()}`,
              actor: user?.full_name || "You",
              action: "Created task",
              previous_status: null,
              new_status: newTask.status,
              timestamp: new Date().toISOString(),
            },
          ],
        }
        setTasks((prev) => [created, ...prev])
      } else {
        const created = await tasksApi.create(newTask)
        setTasks((prev) => [created, ...prev])
      }
      toast({ variant: "success", title: "Task created" })
      setNewTask((prev) => ({
        ...prev,
        title: "",
        description: "",
        assignee_name: "",
        start_date: "",
        deadline: "",
      }))
      setCreateOpen(false)
    } catch (err) {
      toast({ variant: "error", title: "Failed to create task", description: err?.message })
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateStatus = async (taskId, nextStatus) => {
    try {
      if (!isDemoMode) {
        await tasksApi.update(taskId, { status: nextStatus })
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: nextStatus,
                history: [
                  ...(t.history || []),
                  {
                    id: `h-${Date.now()}`,
                    actor: user?.full_name || "User",
                    action: "Updated status",
                    previous_status: t.status,
                    new_status: nextStatus,
                    timestamp: new Date().toISOString(),
                  },
                ],
              }
            : t
        )
      )
      setSelectedTask((prev) => (prev && prev.id === taskId ? { ...prev, status: nextStatus } : prev))
      toast({ variant: "success", title: "Task status updated" })
    } catch (err) {
      toast({ variant: "error", title: "Status update failed", description: err?.message })
    }
  }

  const handleAddComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim() || !selectedTask) return
    try {
      if (!isDemoMode) {
        await tasksApi.addComment(selectedTask.id, { content: commentText.trim() })
      }
      const comment = {
        id: `c-${Date.now()}`,
        author: user?.full_name || user?.github_username || "Member",
        content: commentText.trim(),
        created_at: new Date().toISOString(),
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === selectedTask.id ? { ...t, comments: [...(t.comments || []), comment] } : t
        )
      )
      setSelectedTask((prev) => ({ ...prev, comments: [...(prev.comments || []), comment] }))
      setCommentText("")
    } catch (err) {
      toast({ variant: "error", title: "Failed to add comment", description: err?.message })
    }
  }

  const handleAddDeliverable = async (e) => {
    e.preventDefault()
    if (!deliverableForm.title.trim() || !selectedTask) return
    try {
      if (!isDemoMode) {
        await tasksApi.addDeliverable(selectedTask.id, deliverableForm)
      }
      const item = {
        id: `d-${Date.now()}`,
        ...deliverableForm,
        submitted_at: new Date().toISOString(),
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === selectedTask.id
            ? { ...t, deliverables: [...(t.deliverables || []), item] }
            : t
        )
      )
      setSelectedTask((prev) => ({
        ...prev,
        deliverables: [...(prev.deliverables || []), item],
      }))
      setDeliverableForm({ title: "", url: "", type: "github_pr" })
      toast({ variant: "success", title: "Deliverable submitted" })
    } catch (err) {
      toast({ variant: "error", title: "Failed to submit deliverable", description: err?.message })
    }
  }

  const handleDeleteTask = async () => {
    if (!deleteTarget) return
    try {
      if (!isDemoMode) {
        await tasksApi.delete(deleteTarget.id)
      }
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id))
      if (selectedTask?.id === deleteTarget.id) setSelectedTask(null)
      toast({ variant: "success", title: "Task deleted" })
    } catch (err) {
      toast({ variant: "error", title: "Failed to delete task", description: err?.message })
    } finally {
      setDeleteTarget(null)
    }
  }

  if (loading) return <PageLoadingSkeleton />

  const allowEdit = !user?.role || canManageTasks(user.role)
  const allowDelete = !user?.role || canDeleteTask(user.role)
  const memberOptions = isDemoMode ? DEMO_TEAMS[0]?.members || [] : []

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Task Management
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Manage project tasks, priorities, deliverables, and complete audit history.
          </p>
        </div>

        {allowEdit && (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" />
            New Task
          </Button>
        )}
      </div>

      {error && <ErrorState message={error} onRetry={loadTasks} />}

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="flex w-full rounded-lg border border-neutral-200 bg-white p-0.5 text-xs sm:w-auto">
            <button
              type="button"
              onClick={() => setScope("all")}
              className={`flex-1 rounded-md px-2.5 py-1.5 font-medium cursor-pointer sm:flex-none sm:py-1 ${
                scope === "all" ? "bg-neutral-900 text-white" : "text-neutral-600"
              }`}
            >
              Team Tasks
            </button>
            <button
              type="button"
              onClick={() => setScope("my")}
              className={`flex-1 rounded-md px-2.5 py-1.5 font-medium cursor-pointer sm:flex-none sm:py-1 ${
                scope === "my" ? "bg-neutral-900 text-white" : "text-neutral-600"
              }`}
            >
              My Tasks
            </button>
          </div>

          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search tasks..."
            className="w-full sm:w-56"
          />

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger className="min-w-[8.5rem] flex-1 bg-white sm:w-36 sm:flex-none">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="min-w-[8.5rem] flex-1 bg-white sm:w-36 sm:flex-none">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="review">Review</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center self-end rounded-lg border border-neutral-200 bg-white p-0.5 sm:self-auto">
          <Button
            size="icon-xs"
            variant={viewMode === "kanban" ? "secondary" : "ghost"}
            onClick={() => setViewMode("kanban")}
            aria-label="Kanban board"
          >
            <LayoutGrid className="size-3.5" />
          </Button>
          <Button
            size="icon-xs"
            variant={viewMode === "list" ? "secondary" : "ghost"}
            onClick={() => setViewMode("list")}
            aria-label="List view"
          >
            <List className="size-3.5" />
          </Button>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks found"
          description="Create a task or adjust your active filters."
          actionLabel={allowEdit ? "Create Task" : undefined}
          onAction={allowEdit ? () => setCreateOpen(true) : undefined}
        />
      ) : viewMode === "kanban" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id)
            return (
              <div
                key={col.id}
                className="flex flex-col rounded-xl border border-neutral-200 bg-neutral-50/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                    {col.label}
                  </h2>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-neutral-600 ring-1 ring-neutral-200">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedTask(task)}
                      className="w-full rounded-2xl border border-neutral-200 bg-surface p-4 text-left shadow-warm transition-all duration-200 hover:-translate-y-0.5 hover:border-neutral-300 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={task.priority} />
                        <span className="text-[11px] text-neutral-400">
                          {formatDate(task.deadline)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-semibold text-neutral-900 leading-snug">
                        {task.title}
                      </p>
                      <p className="mt-1.5 text-[11px] text-neutral-500">
                        {task.assignee_name || "Unassigned"}
                      </p>
                    </button>
                  ))}
                  {colTasks.length === 0 && (
                    <div className="rounded-lg border border-dashed border-neutral-200 py-6 text-center text-[11px] text-neutral-400">
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Deadline</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((task) => (
                  <TableRow
                    key={task.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedTask(task)}
                  >
                    <TableCell className="font-medium text-neutral-900">{task.title}</TableCell>
                    <TableCell className="text-xs text-neutral-600">
                      {task.assignee_name || "Unassigned"}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={task.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={task.status} />
                    </TableCell>
                    <TableCell className="text-xs text-neutral-500">
                      {formatDate(task.deadline)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Create Task Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Task</DialogTitle>
            <DialogDescription>
              Assign work with a clear priority and deadline.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTask} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="task-title">Task Title</Label>
              <Input
                id="task-title"
                required
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                placeholder="e.g. Implement OAuth state verification"
              />
            </div>

            {!routeProjectId && projects.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="task-project">Project</Label>
                <Select
                  value={String(newTask.project_id)}
                  onValueChange={(val) => setNewTask({ ...newTask, project_id: val })}
                >
                  <SelectTrigger id="task-project">
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="task-assignee">Assigned Member</Label>
                {memberOptions.length > 0 ? (
                  <Select
                    value={newTask.assignee_name}
                    onValueChange={(val) => setNewTask({ ...newTask, assignee_name: val })}
                  >
                    <SelectTrigger id="task-assignee">
                      <SelectValue placeholder="Select member" />
                    </SelectTrigger>
                    <SelectContent>
                      {memberOptions.map((m) => (
                        <SelectItem key={m.id} value={m.full_name}>
                          {m.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="task-assignee"
                    value={newTask.assignee_name}
                    onChange={(e) => setNewTask({ ...newTask, assignee_name: e.target.value })}
                    placeholder="Member name"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="task-priority">Priority</Label>
                <Select
                  value={newTask.priority}
                  onValueChange={(val) => setNewTask({ ...newTask, priority: val })}
                >
                  <SelectTrigger id="task-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="task-start">Start Date</Label>
                <Input
                  id="task-start"
                  type="date"
                  value={newTask.start_date}
                  onChange={(e) => setNewTask({ ...newTask, start_date: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-deadline">Deadline</Label>
                <Input
                  id="task-deadline"
                  type="date"
                  value={newTask.deadline}
                  onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-desc">Description</Label>
              <Textarea
                id="task-desc"
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                placeholder="Describe acceptance criteria and deliverables..."
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create Task"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Task Details Dialog */}
      <Dialog open={Boolean(selectedTask)} onOpenChange={(open) => !open && setSelectedTask(null)}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {selectedTask && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedTask.priority} />
                  <StatusBadge status={selectedTask.status} />
                </div>
                <DialogTitle className="mt-2 text-lg">{selectedTask.title}</DialogTitle>
                <DialogDescription>
                  Assigned to {selectedTask.assignee_name || "Unassigned"} • Due{" "}
                  {formatDate(selectedTask.deadline)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                <p className="text-sm leading-relaxed text-neutral-700">
                  {selectedTask.description || "No description provided."}
                </p>

                {allowEdit && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-neutral-700">Status:</span>
                      <Select
                        value={selectedTask.status}
                        onValueChange={(val) => handleUpdateStatus(selectedTask.id, val)}
                      >
                        <SelectTrigger className="h-8 w-36 bg-white text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todo">To Do</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="review">Review</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {allowDelete && (
                      <Button
                        variant="outline"
                        size="xs"
                        className="bg-white text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteTarget(selectedTask)}
                      >
                        <Trash2 className="size-3.5" />
                        Delete
                      </Button>
                    )}
                  </div>
                )}

                <Tabs defaultValue="comments">
                  <TabsList>
                    <TabsTrigger value="comments">
                      <MessageSquare className="size-3.5" />
                      Comments ({selectedTask.comments?.length || 0})
                    </TabsTrigger>
                    <TabsTrigger value="deliverables">
                      <Paperclip className="size-3.5" />
                      Deliverables ({selectedTask.deliverables?.length || 0})
                    </TabsTrigger>
                    <TabsTrigger value="history">
                      <History className="size-3.5" />
                      History ({selectedTask.history?.length || 0})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="comments" className="space-y-3">
                    {(selectedTask.comments || []).map((c) => (
                      <div key={c.id} className="rounded-lg border border-neutral-200 p-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-neutral-900">{c.author}</span>
                          <span className="text-neutral-400">{formatDateTime(c.created_at)}</span>
                        </div>
                        <p className="mt-1 text-neutral-700">{c.content}</p>
                      </div>
                    ))}
                    {allowEdit && (
                      <form onSubmit={handleAddComment} className="flex gap-2">
                        <Input
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Add a comment..."
                        />
                        <Button type="submit" size="sm">
                          Post
                        </Button>
                      </form>
                    )}
                  </TabsContent>

                  <TabsContent value="deliverables" className="space-y-3">
                    {(selectedTask.deliverables || []).map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between rounded-lg border border-neutral-200 p-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-neutral-900">{d.title}</p>
                          <p className="text-neutral-500">
                            {d.type} • {formatDateTime(d.submitted_at)}
                          </p>
                        </div>
                        {d.url && (
                          <a
                            href={d.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-neutral-900 underline"
                          >
                            Open Link
                          </a>
                        )}
                      </div>
                    ))}
                    {allowEdit && (
                      <form
                        onSubmit={handleAddDeliverable}
                        className="space-y-2.5 rounded-lg border border-neutral-200 bg-neutral-50 p-3"
                      >
                        <p className="text-xs font-semibold text-neutral-900">Submit Deliverable</p>
                        <Input
                          value={deliverableForm.title}
                          onChange={(e) =>
                            setDeliverableForm({ ...deliverableForm, title: e.target.value })
                          }
                          placeholder="Deliverable title (e.g. PR #42 or Design Doc)"
                        />
                        <div className="flex gap-2">
                          <Input
                            value={deliverableForm.url}
                            onChange={(e) =>
                              setDeliverableForm({ ...deliverableForm, url: e.target.value })
                            }
                            placeholder="https://github.com/..."
                          />
                          <Button type="submit" size="sm">
                            Submit
                          </Button>
                        </div>
                      </form>
                    )}
                  </TabsContent>

                  <TabsContent value="history" className="space-y-2">
                    {(selectedTask.history || []).length === 0 ? (
                      <p className="text-xs text-neutral-500">No history entries recorded yet.</p>
                    ) : (
                      selectedTask.history.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between border-b border-neutral-100 py-2 text-xs"
                        >
                          <span className="text-neutral-700">
                            <strong>{h.actor}</strong> — {h.action}
                            {h.new_status ? ` (${h.new_status})` : ""}
                          </span>
                          <span className="text-neutral-400">{formatDateTime(h.timestamp)}</span>
                        </div>
                      ))
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Task"
        description={`Delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Task"
        onConfirm={handleDeleteTask}
      />
    </div>
  )
}
