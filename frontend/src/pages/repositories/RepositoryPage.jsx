import * as React from "react"
import { useParams } from "react-router-dom"
import {
  GitBranch,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Lock,
  Globe,
} from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { projectsApi, repositoriesApi } from "@/services/api/endpoints"
import { DEMO_PROJECTS, DEMO_REPOSITORY } from "@/services/demoData"
import { formatDate, formatDateTime, parseGithubRepoUrl } from "@/utils/formatters"
import { canSubmitRepository } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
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
import { StatusBadge } from "@/components/common/StatusBadge"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"
import { ConfirmDialog } from "@/components/modals/ConfirmDialog"

export function RepositoryPage() {
  const { id: routeProjectId } = useParams()
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [projects, setProjects] = React.useState([])
  const [selectedProjectId, setSelectedProjectId] = React.useState(routeProjectId || "")
  const [repo, setRepo] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")

  const [repoUrl, setRepoUrl] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [syncing, setSyncing] = React.useState(false)
  const [disconnectOpen, setDisconnectOpen] = React.useState(false)
  const [disconnecting, setDisconnecting] = React.useState(false)

  const parsedUrl = React.useMemo(() => parseGithubRepoUrl(repoUrl), [repoUrl])

  const loadWorkspace = React.useCallback(async (overrideProjectId) => {
    setLoading(true)
    setError("")

    if (isDemoMode) {
      setProjects(DEMO_PROJECTS)
      const targetId = overrideProjectId || routeProjectId || DEMO_PROJECTS[0]?.id
      setSelectedProjectId(targetId)
      const proj = DEMO_PROJECTS.find((p) => p.id === targetId)
      setRepo(proj?.repository_id ? DEMO_REPOSITORY : null)
      setLoading(false)
      return
    }

    try {
      const projRes = await projectsApi.list()
      const projList = Array.isArray(projRes) ? projRes : projRes?.items || []
      setProjects(projList)

      const targetId = overrideProjectId || routeProjectId || projList[0]?.id || ""
      setSelectedProjectId(targetId)

      const targetProject = projList.find((p) => String(p.id) === String(targetId))
      if (targetProject?.repository_id) {
        const repoData = await repositoriesApi.get(targetProject.repository_id)
        setRepo(repoData)
      } else {
        setRepo(null)
      }
    } catch (err) {
      setError(err?.message || "Failed to load repository information.")
    } finally {
      setLoading(false)
    }
  }, [routeProjectId, isDemoMode])

  React.useEffect(() => {
    loadWorkspace()
  }, [loadWorkspace])

  const handleProjectChange = (pid) => {
    setSelectedProjectId(pid)
    loadWorkspace(pid)
  }

  const handleSubmitRepo = async (e) => {
    e.preventDefault()
    if (!parsedUrl.valid) {
      toast({ variant: "error", title: "Invalid Repository URL", description: parsedUrl.error })
      return
    }
    if (!selectedProjectId) {
      toast({ variant: "error", title: "Select a project first" })
      return
    }

    setSubmitting(true)
    try {
      if (isDemoMode) {
        setRepo({
          ...DEMO_REPOSITORY,
          owner: parsedUrl.owner,
          name: parsedUrl.repo,
          url: parsedUrl.normalizedUrl,
          last_synced_at: new Date().toISOString(),
        })
        toast({
          variant: "success",
          title: "Repository connected (Demo)",
          description: `${parsedUrl.owner}/${parsedUrl.repo} verified and synchronized.`,
        })
      } else {
        const data = await repositoriesApi.submit({
          project_id: selectedProjectId,
          url: parsedUrl.normalizedUrl,
          owner: parsedUrl.owner,
          name: parsedUrl.repo,
        })
        setRepo(data)
        toast({
          variant: "success",
          title: "Repository connected",
          description: "Initial synchronization started.",
        })
      }
      setRepoUrl("")
    } catch (err) {
      toast({
        variant: "error",
        title: "Repository verification failed",
        description: err?.message || "Could not verify repository access.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleSync = async () => {
    if (!repo?.id) return
    setSyncing(true)
    try {
      if (isDemoMode) {
        setRepo((prev) => ({
          ...prev,
          sync_status: "synced",
          last_synced_at: new Date().toISOString(),
        }))
        toast({ variant: "success", title: "Repository synchronized" })
      } else {
        const updated = await repositoriesApi.sync(repo.id)
        setRepo(updated)
        toast({ variant: "success", title: "Repository synchronization complete" })
      }
    } catch (err) {
      toast({
        variant: "error",
        title: "Synchronization failed",
        description: err?.message,
      })
    } finally {
      setSyncing(false)
    }
  }

  const handleDisconnect = async () => {
    if (!repo?.id) return
    setDisconnecting(true)
    try {
      if (!isDemoMode) {
        await repositoriesApi.delete(repo.id)
      }
      setRepo(null)
      toast({ variant: "success", title: "Repository disconnected" })
    } catch (err) {
      toast({
        variant: "error",
        title: "Failed to disconnect repository",
        description: err?.message,
      })
    } finally {
      setDisconnecting(false)
      setDisconnectOpen(false)
    }
  }

  if (loading) return <PageLoadingSkeleton />

  const allowManageRepo = !user?.role || canSubmitRepository(user.role)
  const currentProject = projects.find((p) => String(p.id) === String(selectedProjectId))

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            Repository Analytics & Integration
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Connect GitHub repositories, verify access, and inspect synchronized commits, pull requests, reviews, and issues.
          </p>
        </div>

        {!routeProjectId && projects.length > 0 && (
          <Select value={String(selectedProjectId)} onValueChange={handleProjectChange}>
            <SelectTrigger className="w-full bg-white sm:w-64">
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

      {error && <ErrorState message={error} onRetry={loadWorkspace} />}

      {!repo ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Submit GitHub Repository</CardTitle>
              <CardDescription>
                Connect a public or authorized private GitHub repository to{" "}
                <strong>{currentProject?.title || "this project"}</strong>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!allowManageRepo ? (
                <EmptyState
                  icon={GitBranch}
                  title="No repository connected"
                  description="Only Team Leaders can submit and verify GitHub repositories for a project."
                />
              ) : (
                <form onSubmit={handleSubmitRepo} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="repo-url">GitHub Repository URL</Label>
                    <Input
                      id="repo-url"
                      value={repoUrl}
                      onChange={(e) => setRepoUrl(e.target.value)}
                      placeholder="https://github.com/organization/smart-attendance"
                    />
                    {repoUrl && !parsedUrl.valid && (
                      <p className="flex items-center gap-1 text-xs text-red-600">
                        <AlertCircle className="size-3.5" />
                        {parsedUrl.error}
                      </p>
                    )}
                    {repoUrl && parsedUrl.valid && (
                      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                        <span>
                          Owner: <strong className="text-neutral-900">{parsedUrl.owner}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Repository: <strong className="text-neutral-900">{parsedUrl.repo}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <Button type="submit" disabled={submitting || !parsedUrl.valid}>
                    <GitBranch className="size-3.5" />
                    {submitting ? "Verifying & Connecting..." : "Verify & Connect Repository"}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <Card className="bg-neutral-50/70">
            <CardHeader>
              <CardTitle>Verification & Private Repos</CardTitle>
              <CardDescription>How CollabTrace connects to GitHub</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-neutral-600 leading-relaxed">
              <p>
                <strong>1. URL & Ownership Check:</strong> CollabTrace validates the GitHub URL and verifies repository existence.
              </p>
              <p>
                <strong>2. Private Repositories:</strong> Private repositories require the CollabTrace GitHub App to be installed with read-only permissions.
              </p>
              <p>
                <strong>3. Idempotent Sync:</strong> Commits, pull requests, reviews, and issues are imported without creating duplicates.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Repository Summary Card */}
          <Card>
            <CardHeader className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="break-all text-lg sm:break-normal">
                    {repo.owner}/{repo.name}
                  </CardTitle>
                  <StatusBadge status={repo.sync_status || "synced"} />
                  <Badge variant="outline" className="gap-1">
                    {repo.visibility === "private" ? (
                      <Lock className="size-3" />
                    ) : (
                      <Globe className="size-3" />
                    )}
                    {repo.visibility || "public"}
                  </Badge>
                </div>
                <CardDescription>{repo.description || "Connected GitHub repository"}</CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {repo.url && (
                  <Button variant="outline" size="sm" className="bg-white" asChild>
                    <a href={repo.url} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-3.5" />
                      GitHub
                    </a>
                  </Button>
                )}
                <Button size="sm" onClick={handleSync} disabled={syncing}>
                  <RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />
                  {syncing
                    ? "Synchronizing..."
                    : repo.sync_status === "failed"
                      ? "Retry Sync"
                      : "Sync Now"}
                </Button>
                {allowManageRepo && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white text-red-600 hover:bg-red-50"
                    onClick={() => setDisconnectOpen(true)}
                  >
                    <Trash2 className="size-3.5" />
                    Disconnect
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 border-t border-neutral-100 pt-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-neutral-500">Default Branch</p>
                <p className="mt-0.5 font-mono font-medium text-neutral-900">
                  {repo.default_branch || "main"}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Primary Language</p>
                <p className="mt-0.5 font-medium text-neutral-900">{repo.language || "—"}</p>
              </div>
              <div>
                <p className="text-neutral-500">Connected Project</p>
                <p className="mt-0.5 font-medium text-neutral-900">
                  {currentProject?.title || "—"}
                </p>
              </div>
              <div>
                <p className="text-neutral-500">Last Synchronized</p>
                <p className="mt-0.5 font-medium text-neutral-900">
                  {formatDateTime(repo.last_synced_at)}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Repository Activity Tabs */}
          <Tabs defaultValue="commits">
            <TabsList>
              <TabsTrigger value="commits">
                Commits ({repo.commits?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="prs">
                Pull Requests ({repo.pull_requests?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="reviews">
                Reviews ({repo.reviews?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="issues">
                Issues ({repo.issues?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="contributors">
                Contributors ({repo.contributors?.length || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="commits">
              <Card>
                <CardContent className="p-0">
                  {!repo.commits?.length ? (
                    <div className="p-5">
                      <EmptyState
                        icon={GitBranch}
                        title="No commits recorded"
                        description="Synchronize the repository to import commit history."
                      />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>SHA</TableHead>
                          <TableHead>Message</TableHead>
                          <TableHead>Author</TableHead>
                          <TableHead>Timestamp</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {repo.commits.map((c) => (
                          <TableRow key={c.sha}>
                            <TableCell className="font-mono text-xs text-neutral-600">
                              {String(c.sha).slice(0, 7)}
                            </TableCell>
                            <TableCell className="font-medium text-neutral-900">
                              {c.message}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-600">
                              @{c.author || "unresolved"}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-500 whitespace-nowrap">
                              {formatDateTime(c.timestamp)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="prs">
              <Card>
                <CardContent className="p-0">
                  {!repo.pull_requests?.length ? (
                    <div className="p-5">
                      <EmptyState
                        icon={GitBranch}
                        title="No pull requests recorded"
                        description="Pull requests from GitHub will appear here after synchronization."
                      />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>PR</TableHead>
                          <TableHead>Author</TableHead>
                          <TableHead>State</TableHead>
                          <TableHead>Review Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Merged</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {repo.pull_requests.map((pr) => (
                          <TableRow key={pr.number}>
                            <TableCell className="font-medium text-neutral-900">
                              #{pr.number} {pr.title}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-600">@{pr.author}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{pr.state}</Badge>
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={pr.review_status || "pending"} />
                            </TableCell>
                            <TableCell className="text-xs text-neutral-500">
                              {formatDate(pr.created_at)}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-500">
                              {formatDate(pr.merged_at)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reviews">
              <Card>
                <CardContent className="p-0">
                  {!repo.reviews?.length ? (
                    <div className="p-5">
                      <EmptyState
                        icon={GitBranch}
                        title="No pull request reviews recorded"
                        description="Peer reviews will appear here once teammates review pull requests on GitHub."
                      />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Reviewer</TableHead>
                          <TableHead>Pull Request</TableHead>
                          <TableHead>Review State</TableHead>
                          <TableHead>Timestamp</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {repo.reviews.map((rev) => (
                          <TableRow key={rev.id || `${rev.pr_number}-${rev.timestamp}`}>
                            <TableCell className="font-medium text-neutral-900">
                              @{rev.reviewer}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-600">
                              PR #{rev.pr_number}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{rev.state}</Badge>
                            </TableCell>
                            <TableCell className="text-xs text-neutral-500">
                              {formatDateTime(rev.timestamp)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="issues">
              <Card>
                <CardContent className="p-0">
                  {!repo.issues?.length ? (
                    <div className="p-5">
                      <EmptyState
                        icon={GitBranch}
                        title="No issues recorded"
                        description="GitHub issues (excluding pull requests) appear here."
                      />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Issue</TableHead>
                          <TableHead>Creator</TableHead>
                          <TableHead>Assignees</TableHead>
                          <TableHead>Labels</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {repo.issues.map((issue) => (
                          <TableRow key={issue.number}>
                            <TableCell className="font-medium text-neutral-900">
                              #{issue.number} {issue.title}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-600">
                              @{issue.creator}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-600">
                              {(issue.assignees || []).map((a) => `@${a}`).join(", ") || "—"}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {(issue.labels || []).map((lbl) => (
                                  <Badge key={lbl} variant="secondary" className="text-[10px]">
                                    {lbl}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{issue.status}</Badge>
                            </TableCell>
                            <TableCell className="text-xs text-neutral-500">
                              {formatDate(issue.created_at)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="contributors">
              <Card>
                <CardContent className="p-0">
                  {!repo.contributors?.length ? (
                    <div className="p-5">
                      <EmptyState
                        icon={GitBranch}
                        title="No contributors mapped"
                        description="Contributors appear once commits or pull requests are synchronized."
                      />
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Contributor</TableHead>
                          <TableHead>GitHub Username</TableHead>
                          <TableHead>Commits</TableHead>
                          <TableHead>Pull Requests</TableHead>
                          <TableHead>Reviews</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {repo.contributors.map((con) => (
                          <TableRow key={con.github_username}>
                            <TableCell className="font-medium text-neutral-900">
                              {con.full_name || con.github_username}
                            </TableCell>
                            <TableCell className="text-xs text-neutral-600">
                              @{con.github_username}
                            </TableCell>
                            <TableCell className="tabular-nums">{con.commits ?? 0}</TableCell>
                            <TableCell className="tabular-nums">{con.prs ?? 0}</TableCell>
                            <TableCell className="tabular-nums">{con.reviews ?? 0}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}

      <ConfirmDialog
        open={disconnectOpen}
        onOpenChange={setDisconnectOpen}
        title="Disconnect Repository"
        description="Disconnecting will stop future synchronizations for this project. Existing historical records remain archived."
        confirmLabel="Disconnect"
        loading={disconnecting}
        onConfirm={handleDisconnect}
      />
    </div>
  )
}
