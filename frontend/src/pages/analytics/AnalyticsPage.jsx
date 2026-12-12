import * as React from "react"
import { useParams } from "react-router-dom"
import { BarChart3, Info, Play } from "lucide-react"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { analyticsApi, mlApi, projectsApi } from "@/services/api/endpoints"
import { DEMO_ANALYTICS, DEMO_PROJECTS } from "@/services/demoData"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"
import {
  ChartCard,
  NeutralAreaChart,
  NeutralBarChart,
  NeutralLineChart,
} from "@/components/charts/NeutralCharts"

export function AnalyticsPage() {
  const { id: routeProjectId } = useParams()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [projects, setProjects] = React.useState([])
  const [selectedProjectId, setSelectedProjectId] = React.useState(routeProjectId || "")
  const [overview, setOverview] = React.useState(null)
  const [members, setMembers] = React.useState([])
  const [weekly, setWeekly] = React.useState([])
  const [selectedMemberId, setSelectedMemberId] = React.useState("")
  const [mlStatus, setMlStatus] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [analyzing, setAnalyzing] = React.useState(false)
  const [error, setError] = React.useState("")

  const loadAnalytics = React.useCallback(async (overrideProjectId) => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      const pid = overrideProjectId || routeProjectId || DEMO_PROJECTS[0]?.id
      setSelectedProjectId(pid)
      setOverview(DEMO_ANALYTICS.summary)
      setMembers(DEMO_ANALYTICS.member_metrics)
      setWeekly(DEMO_ANALYTICS.weekly_activity)
      setSelectedMemberId(DEMO_ANALYTICS.member_metrics[0]?.member_id || "")
      setMlStatus({ status: "ready", message: "Analysis up to date (6 weeks of data)." })
      setLoading(false)
      return
    }

    try {
      const projRes = await projectsApi.list()
      const projList = Array.isArray(projRes) ? projRes : projRes?.items || []
      setProjects(projList)

      const pid = overrideProjectId || routeProjectId || projList[0]?.id || ""
      setSelectedProjectId(pid)

      if (!pid) {
        setOverview(null)
        setMembers([])
        setWeekly([])
        setLoading(false)
        return
      }

      const [ovRes, memRes, actRes, mlRes] = await Promise.allSettled([
        analyticsApi.getOverview(pid),
        analyticsApi.getMembers(pid),
        analyticsApi.getActivity(pid),
        mlApi.getStatus(pid),
      ])

      if (ovRes.status === "fulfilled") setOverview(ovRes.value)
      if (memRes.status === "fulfilled") {
        const list = Array.isArray(memRes.value) ? memRes.value : memRes.value?.items || []
        setMembers(list)
        if (list.length > 0) setSelectedMemberId(list[0].member_id || list[0].id || "")
      }
      if (actRes.status === "fulfilled") {
        setWeekly(Array.isArray(actRes.value?.weekly) ? actRes.value.weekly : [])
      }
      if (mlRes.status === "fulfilled") setMlStatus(mlRes.value)
    } catch (err) {
      setError(err?.message || "Failed to load collaboration analytics.")
    } finally {
      setLoading(false)
    }
  }, [routeProjectId, isDemoMode])

  React.useEffect(() => {
    loadAnalytics()
  }, [loadAnalytics])

  const handleProjectChange = (pid) => {
    setSelectedProjectId(pid)
    loadAnalytics(pid)
  }

  const handleRunAnalysis = async () => {
    if (!selectedProjectId) return
    setAnalyzing(true)
    try {
      if (!isDemoMode) {
        await mlApi.analyze(selectedProjectId)
      }
      toast({
        variant: "success",
        title: "Collaboration analysis completed",
        description: "Member metrics and pattern checks have been updated.",
      })
      await loadAnalytics()
    } catch (err) {
      toast({
        variant: "error",
        title: "Analysis failed",
        description: err?.message,
      })
    } finally {
      setAnalyzing(false)
    }
  }

  if (loading) return <PageLoadingSkeleton />

  const activeMember = members.find(
    (m) => String(m.member_id || m.id) === String(selectedMemberId)
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Collaboration Insights
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Recorded GitHub activity, internal task completion, and workload distribution.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          {!routeProjectId && projects.length > 0 && (
            <Select value={String(selectedProjectId)} onValueChange={handleProjectChange}>
              <SelectTrigger className="w-full bg-white sm:w-56">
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
          )}
          {selectedProjectId && (
            <Button size="sm" className="w-full sm:w-auto" onClick={handleRunAnalysis} disabled={analyzing}>
              <Play className="size-3.5" />
              {analyzing ? "Analyzing..." : "Run ML Analysis"}
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadAnalytics} />}

      {/* Context Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-white p-3.5 text-xs text-neutral-600">
        <Info className="mt-0.5 size-4 shrink-0 text-neutral-500" />
        <p className="leading-relaxed">
          <strong>Interpretation Note:</strong> Recorded activity (commits, pull requests, task updates) is distinct from actual contribution quality. CollabTrace does not rank team members or equate commit volume with effort.
          {mlStatus?.message ? ` • Model status: ${mlStatus.message}` : ""}
        </p>
      </div>

      {!selectedProjectId ? (
        <EmptyState
          icon={BarChart3}
          title="No project selected"
          description="Create a project and connect a repository to view collaboration insights."
        />
      ) : (
        <Tabs defaultValue="team">
          <TabsList>
            <TabsTrigger value="team">Team Analytics</TabsTrigger>
            <TabsTrigger value="individual">Individual Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="team" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Total Recorded Activities</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {overview?.total_activities ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Completed Tasks</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {overview?.completed_tasks ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Pending Tasks</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {overview?.pending_tasks ?? 0}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Active Contributors</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                    {overview?.active_members ?? members.length}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <ChartCard
                title="Weekly Collaboration Activity"
                description="Commits, pull requests, reviews, and task updates over time."
                period="Weekly"
                data={weekly}
              >
                <NeutralBarChart
                  data={weekly}
                  xKey="label"
                  series={[
                    { key: "commits", label: "Commits" },
                    { key: "prs", label: "Pull Requests" },
                    { key: "reviews", label: "Reviews" },
                    { key: "tasks", label: "Tasks" },
                  ]}
                />
              </ChartCard>

              <ChartCard
                title="Participation Trend"
                description="Combined weekly participation across repository and tasks."
                period="Weekly"
                data={weekly}
              >
                <NeutralAreaChart
                  data={weekly}
                  xKey="label"
                  series={[
                    { key: "commits", label: "Commits" },
                    { key: "tasks", label: "Tasks" },
                  ]}
                />
              </ChartCard>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Member Activity & Workload Distribution</CardTitle>
                <CardDescription>
                  Multi-signal summary combining repository participation and internal task completion.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {members.length === 0 ? (
                  <div className="p-5 pt-0">
                    <EmptyState
                      icon={BarChart3}
                      title="No member metrics calculated"
                      description="Run ML Analysis after synchronizing repository activity and tasks."
                    />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Member</TableHead>
                        <TableHead>Commits / Wk</TableHead>
                        <TableHead>PRs Created</TableHead>
                        <TableHead>PRs Reviewed</TableHead>
                        <TableHead>Tasks Done</TableHead>
                        <TableHead>Workload Share</TableHead>
                        <TableHead>Consistency</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((m) => (
                        <TableRow key={m.member_id || m.github_username}>
                          <TableCell>
                            <p className="font-medium text-neutral-900">{m.full_name}</p>
                            <p className="text-xs text-neutral-500">@{m.github_username}</p>
                          </TableCell>
                          <TableCell className="tabular-nums">{m.commits_per_week ?? 0}</TableCell>
                          <TableCell className="tabular-nums">
                            {m.pull_requests_created ?? 0}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {m.pull_requests_reviewed ?? 0}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {m.tasks_completed ?? 0} / {m.tasks_assigned ?? 0}
                          </TableCell>
                          <TableCell className="tabular-nums">{m.workload_share ?? 0}%</TableCell>
                          <TableCell className="tabular-nums">
                            {m.activity_consistency != null
                              ? `${Math.round(m.activity_consistency * 100)}%`
                              : "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="individual" className="space-y-6">
            {members.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No individual metrics available"
                description="Synchronize data and run analysis to inspect member-level collaboration patterns."
              />
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-neutral-600">Select Member:</span>
                  <Select
                    value={String(selectedMemberId)}
                    onValueChange={setSelectedMemberId}
                  >
                    <SelectTrigger className="w-64 bg-white">
                      <SelectValue placeholder="Choose a member" />
                    </SelectTrigger>
                    <SelectContent>
                      {members.map((m) => (
                        <SelectItem
                          key={m.member_id || m.id}
                          value={String(m.member_id || m.id)}
                        >
                          {m.full_name} (@{m.github_username})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {activeMember && (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>Commits / Week</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                          {activeMember.commits_per_week ?? 0}
                        </p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>PR & Review Participation</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                          {(activeMember.pull_requests_created ?? 0) +
                            (activeMember.pull_requests_reviewed ?? 0)}
                        </p>
                        <p className="mt-1 text-xs text-neutral-500">
                          {activeMember.pull_requests_created ?? 0} PRs •{" "}
                          {activeMember.pull_requests_reviewed ?? 0} reviews
                        </p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>Task Completion</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                          {activeMember.tasks_completed ?? 0} / {activeMember.tasks_assigned ?? 0}
                        </p>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader className="pb-2">
                        <CardDescription>Activity Consistency</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-semibold text-neutral-900 tabular-nums">
                          {activeMember.activity_consistency != null
                            ? `${Math.round(activeMember.activity_consistency * 100)}%`
                            : "—"}
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                )}

                <ChartCard
                  title="Project Activity Timeline"
                  description="Weekly task completion and repository events for comparison against project baseline."
                  period="Weekly"
                  data={weekly}
                >
                  <NeutralLineChart
                    data={weekly}
                    xKey="label"
                    series={[
                      { key: "commits", label: "Commits" },
                      { key: "reviews", label: "Reviews" },
                      { key: "tasks", label: "Tasks" },
                    ]}
                  />
                </ChartCard>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
