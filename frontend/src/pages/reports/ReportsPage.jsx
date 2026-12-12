import * as React from "react"
import { useParams } from "react-router-dom"
import { FileText, Download, Eye, Plus } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { projectsApi, reportsApi } from "@/services/api/endpoints"
import { DEMO_PROJECTS, DEMO_REPORTS } from "@/services/demoData"
import { formatDate, formatDateTime } from "@/utils/formatters"
import { canGenerateReports } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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

const REPORT_SECTIONS = [
  "1. Project details",
  "2. Team members",
  "3. Connected repository",
  "4. Repository activity summary",
  "5. Individual member activity",
  "6. Task completion summary",
  "7. Workload distribution",
  "8. Detected anomalies",
  "9. Supporting evidence",
  "10. Model limitations",
  "11. Reviewer observations",
]

export function ReportsPage() {
  const { id: routeProjectId } = useParams()
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [projects, setProjects] = React.useState([])
  const [selectedProjectId, setSelectedProjectId] = React.useState(routeProjectId || "")
  const [reports, setReports] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")

  const [periodStart, setPeriodStart] = React.useState("")
  const [periodEnd, setPeriodEnd] = React.useState("")
  const [generating, setGenerating] = React.useState(false)
  const [previewReport, setPreviewReport] = React.useState(null)

  const loadReports = React.useCallback(async (overrideProjectId) => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      const pid = overrideProjectId || routeProjectId || DEMO_PROJECTS[0]?.id
      setSelectedProjectId(pid)
      setReports(DEMO_REPORTS.filter((r) => !pid || r.project_id === pid))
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
        setReports([])
        setLoading(false)
        return
      }
      const repRes = await reportsApi.list(pid)
      setReports(Array.isArray(repRes) ? repRes : repRes?.items || [])
    } catch (err) {
      setError(err?.message || "Failed to load reports.")
    } finally {
      setLoading(false)
    }
  }, [routeProjectId, isDemoMode])

  React.useEffect(() => {
    loadReports()
  }, [loadReports])

  const handleProjectChange = (pid) => {
    setSelectedProjectId(pid)
    loadReports(pid)
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    if (!selectedProjectId) return
    setGenerating(true)
    try {
      if (isDemoMode) {
        const proj = projects.find((p) => p.id === selectedProjectId)
        const created = {
          id: `rep-${Date.now()}`,
          project_id: selectedProjectId,
          project_title: proj?.title || "Project",
          period_start: periodStart || "2026-11-01",
          period_end: periodEnd || "2026-12-11",
          generated_at: new Date().toISOString(),
          status: "completed",
          generated_by: user?.full_name || "You",
        }
        setReports((prev) => [created, ...prev])
      } else {
        const created = await reportsApi.generate(selectedProjectId, {
          period_start: periodStart || null,
          period_end: periodEnd || null,
        })
        setReports((prev) => [created, ...prev])
      }
      toast({ variant: "success", title: "Report generated" })
    } catch (err) {
      toast({ variant: "error", title: "Report generation failed", description: err?.message })
    } finally {
      setGenerating(false)
    }
  }

  const handleDownloadPdf = async (report) => {
    if (isDemoMode) {
      toast({
        title: "PDF Download (Demo)",
        description: "In production, this downloads the backend-generated PDF report.",
      })
      return
    }
    try {
      if (report.pdf_url) {
        window.open(report.pdf_url, "_blank", "noopener,noreferrer")
        return
      }
      const blob = await reportsApi.downloadPdf(report.project_id, report.id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `collabtrace-report-${report.id}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast({
        variant: "error",
        title: "Download unavailable",
        description: err?.message || "PDF download endpoint is not available.",
      })
    }
  }

  if (loading) return <PageLoadingSkeleton />

  const allowGenerate = !user?.role || canGenerateReports(user.role)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Project Reports
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Generate structured collaboration reports with repository activity, task progress, and model limitations.
          </p>
        </div>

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
      </div>

      {error && <ErrorState message={error} onRetry={loadReports} />}

      {allowGenerate && selectedProjectId && (
        <Card>
          <CardHeader>
            <CardTitle>Generate New Report</CardTitle>
            <CardDescription>
              Select an optional reporting period to compile authorized project metrics and evidence.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="grid gap-4 sm:flex sm:flex-wrap sm:items-end">
              <div className="space-y-1.5">
                <Label htmlFor="rep-start">Period Start</Label>
                <Input
                  id="rep-start"
                  type="date"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rep-end">Period End</Label>
                <Input
                  id="rep-end"
                  type="date"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full sm:w-auto" disabled={generating}>
                <Plus className="size-3.5" />
                {generating ? "Generating..." : "Generate Report"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {reports.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports generated yet"
          description="Generate a report to preview project collaboration summaries and download a PDF."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Generated Reports</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Reporting Period</TableHead>
                  <TableHead>Generated At</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((rep) => (
                  <TableRow key={rep.id}>
                    <TableCell className="font-medium text-neutral-900">
                      {rep.project_title || "Project Report"}
                    </TableCell>
                    <TableCell className="text-xs text-neutral-600">
                      {formatDate(rep.period_start)} – {formatDate(rep.period_end)}
                    </TableCell>
                    <TableCell className="text-xs text-neutral-500">
                      {formatDateTime(rep.generated_at)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={rep.status || "completed"} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => setPreviewReport(rep)}
                        >
                          <Eye className="size-3.5" />
                          Preview
                        </Button>
                        <Button size="xs" onClick={() => handleDownloadPdf(rep)}>
                          <Download className="size-3.5" />
                          PDF
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Report Preview Dialog */}
      <Dialog
        open={Boolean(previewReport)}
        onOpenChange={(open) => !open && setPreviewReport(null)}
      >
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
          {previewReport && (
            <>
              <DialogHeader>
                <DialogTitle>{previewReport.project_title || "Project"} — Report Preview</DialogTitle>
                <DialogDescription>
                  Period: {formatDate(previewReport.period_start)} to{" "}
                  {formatDate(previewReport.period_end)} • Generated{" "}
                  {formatDateTime(previewReport.generated_at)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 text-xs">
                <p className="text-neutral-600">
                  This report compiles authorized backend records across all 11 standard CollabTrace sections:
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {REPORT_SECTIONS.map((sec) => (
                    <div
                      key={sec}
                      className="rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 font-medium text-neutral-800"
                    >
                      {sec}
                    </div>
                  ))}
                </div>
                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => handleDownloadPdf(previewReport)}>
                    <Download className="size-3.5" />
                    Download PDF
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
