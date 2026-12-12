import * as React from "react"
import { useParams } from "react-router-dom"
import { AlertTriangle, Info, Play, CheckCircle2 } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { anomaliesApi, mlApi, projectsApi } from "@/services/api/endpoints"
import { DEMO_ANOMALIES, DEMO_PROJECTS } from "@/services/demoData"
import { formatDate } from "@/utils/formatters"
import { canReviewAnomalies } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { StatusBadge } from "@/components/common/StatusBadge"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"

export function AnomaliesPage() {
  const { id: routeProjectId } = useParams()
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [projects, setProjects] = React.useState([])
  const [selectedProjectId, setSelectedProjectId] = React.useState(routeProjectId || "")
  const [anomalies, setAnomalies] = React.useState([])
  const [mlStatus, setMlStatus] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [analyzing, setAnalyzing] = React.useState(false)
  const [error, setError] = React.useState("")

  const [selectedAnomaly, setSelectedAnomaly] = React.useState(null)
  const [reviewStatus, setReviewStatus] = React.useState("under_review")
  const [reviewNotes, setReviewNotes] = React.useState("")
  const [savingReview, setSavingReview] = React.useState(false)

  const loadAnomalies = React.useCallback(async (overrideProjectId) => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      const pid = overrideProjectId || routeProjectId || DEMO_PROJECTS[0]?.id
      setSelectedProjectId(pid)
      setAnomalies(DEMO_ANOMALIES.filter((a) => !pid || a.project_id === pid))
      setMlStatus({ status: "ready", sufficient_data: true })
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
        setAnomalies([])
        setLoading(false)
        return
      }

      const [anomRes, mlRes] = await Promise.allSettled([
        anomaliesApi.listByProject(pid),
        mlApi.getStatus(pid),
      ])
      if (anomRes.status === "fulfilled") {
        setAnomalies(Array.isArray(anomRes.value) ? anomRes.value : anomRes.value?.items || [])
      }
      if (mlRes.status === "fulfilled") {
        setMlStatus(mlRes.value)
      }
    } catch (err) {
      setError(err?.message || "Failed to load anomaly findings.")
    } finally {
      setLoading(false)
    }
  }, [routeProjectId, isDemoMode])

  React.useEffect(() => {
    loadAnomalies()
  }, [loadAnomalies])

  const handleProjectChange = (pid) => {
    setSelectedProjectId(pid)
    loadAnomalies(pid)
  }

  const openDetail = (item) => {
    setSelectedAnomaly(item)
    setReviewStatus(item.status || "under_review")
    setReviewNotes(item.reviewer_notes || "")
  }

  const handleRunAnalysis = async () => {
    if (!selectedProjectId) return
    setAnalyzing(true)
    try {
      if (!isDemoMode) {
        await mlApi.analyze(selectedProjectId)
      }
      toast({ variant: "success", title: "Pattern analysis complete" })
      await loadAnomalies()
    } catch (err) {
      toast({ variant: "error", title: "Analysis failed", description: err?.message })
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSaveReview = async (e) => {
    e.preventDefault()
    if (!selectedAnomaly) return
    setSavingReview(true)
    try {
      if (!isDemoMode) {
        await anomaliesApi.review(selectedAnomaly.id, {
          status: reviewStatus,
          reviewer_notes: reviewNotes,
        })
      }
      setAnomalies((prev) =>
        prev.map((a) =>
          a.id === selectedAnomaly.id
            ? { ...a, status: reviewStatus, reviewer_notes: reviewNotes }
            : a
        )
      )
      setSelectedAnomaly((prev) => ({
        ...prev,
        status: reviewStatus,
        reviewer_notes: reviewNotes,
      }))
      toast({ variant: "success", title: "Review saved" })
    } catch (err) {
      toast({ variant: "error", title: "Failed to save review", description: err?.message })
    } finally {
      setSavingReview(false)
    }
  }

  if (loading) return <PageLoadingSkeleton />

  const isReviewer = !user?.role || canReviewAnomalies(user.role)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Anomaly Reports & Review
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Evidence-based collaboration pattern findings with historical context and model limitations.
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
              {analyzing ? "Analyzing..." : "Run Pattern Check"}
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadAnomalies} />}

      <div className="flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-white p-3.5 text-xs text-neutral-600">
        <Info className="mt-0.5 size-4 shrink-0 text-neutral-500" />
        <p className="leading-relaxed">
          <strong>Responsible Review Policy:</strong> Automated anomaly detection identifies unusual statistical or temporal patterns in recorded activity. It is not proof of misconduct, dishonesty, or lack of effort. Team members may review findings on their own activity and add context.
        </p>
      </div>

      {mlStatus && mlStatus.sufficient_data === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
          <strong>Insufficient Data:</strong>{" "}
          {mlStatus.message ||
            "This project does not yet have enough recorded history for Isolation Forest analysis. Statistical baseline checks will be used once more activity is synchronized."}
        </div>
      )}

      {anomalies.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="No anomaly findings"
          description="No unusual collaboration patterns have been flagged for the selected project."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Recorded Findings ({anomalies.length})</CardTitle>
            <CardDescription>
              Select any finding to inspect supporting observations, limitations, and review status.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Time Period</TableHead>
                  <TableHead>Detected</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {anomalies.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-neutral-900">
                      {item.member_name}
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600">
                      {item.project_title || "Project"}
                    </TableCell>
                    <TableCell className="text-xs text-neutral-800">{item.category}</TableCell>
                    <TableCell className="text-xs text-neutral-500">
                      {item.time_window || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-neutral-500">
                      {formatDate(item.detected_at)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={item.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="xs" variant="outline" onClick={() => openDetail(item)}>
                        Inspect
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Anomaly Detail Dialog */}
      <Dialog
        open={Boolean(selectedAnomaly)}
        onOpenChange={(open) => !open && setSelectedAnomaly(null)}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {selectedAnomaly && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={selectedAnomaly.status} />
                  {selectedAnomaly.model_score != null && (
                    <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] font-medium text-neutral-600">
                      Score: {Number(selectedAnomaly.model_score).toFixed(2)}
                    </span>
                  )}
                </div>
                <DialogTitle className="mt-2 text-lg">{selectedAnomaly.category}</DialogTitle>
                <DialogDescription>
                  Member: <strong>{selectedAnomaly.member_name}</strong> • Window:{" "}
                  {selectedAnomaly.time_window || "—"} • Detected:{" "}
                  {formatDate(selectedAnomaly.detected_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-xs">
                <div className="rounded-lg border border-neutral-200 bg-neutral-50/70 p-3.5">
                  <p className="font-semibold text-neutral-900">What happened</p>
                  <p className="mt-1 leading-relaxed text-neutral-700">
                    {selectedAnomaly.summary}
                  </p>
                </div>

                {selectedAnomaly.historical_comparison && (
                  <div>
                    <p className="font-semibold text-neutral-900">Historical baseline comparison</p>
                    <p className="mt-1 leading-relaxed text-neutral-600">
                      {selectedAnomaly.historical_comparison}
                    </p>
                  </div>
                )}

                {selectedAnomaly.supporting_observations?.length > 0 && (
                  <div>
                    <p className="font-semibold text-neutral-900">Supporting observations</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-neutral-600">
                      {selectedAnomaly.supporting_observations.map((obs, i) => (
                        <li key={i}>{obs}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedAnomaly.data_considered?.length > 0 && (
                  <div>
                    <p className="font-semibold text-neutral-900">Data considered</p>
                    <p className="mt-1 text-neutral-600">
                      {selectedAnomaly.data_considered.join(" • ")}
                    </p>
                  </div>
                )}

                {selectedAnomaly.limitations?.length > 0 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3.5">
                    <p className="flex items-center gap-1.5 font-semibold text-amber-900">
                      <AlertTriangle className="size-3.5" />
                      Model & data limitations
                    </p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-amber-900/90">
                      {selectedAnomaly.limitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedAnomaly.suggested_action && (
                  <div>
                    <p className="font-semibold text-neutral-900">Suggested follow-up</p>
                    <p className="mt-1 leading-relaxed text-neutral-600">
                      {selectedAnomaly.suggested_action}
                    </p>
                  </div>
                )}

                {/* Review / Context Form */}
                <form
                  onSubmit={handleSaveReview}
                  className="space-y-3 border-t border-neutral-200 pt-4"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="review-status">Review Status</Label>
                      <Select
                        value={reviewStatus}
                        onValueChange={setReviewStatus}
                        disabled={!isReviewer}
                      >
                        <SelectTrigger id="review-status">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="new">New</SelectItem>
                          <SelectItem value="under_review">Under Review</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="dismissed">Dismissed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="review-notes">
                      {isReviewer ? "Reviewer Observations & Context" : "Member Context Note"}
                    </Label>
                    <Textarea
                      id="review-notes"
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Add context (e.g., offline design work, exam schedule, pair-programming sessions)..."
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={savingReview}>
                      {savingReview ? "Saving..." : "Save Context & Status"}
                    </Button>
                  </div>
                </form>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
