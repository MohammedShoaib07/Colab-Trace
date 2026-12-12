import * as React from "react"
import { Link, useParams } from "react-router-dom"
import { Copy, Check, FolderKanban, Users, ArrowLeft } from "lucide-react"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { teamsApi, projectsApi } from "@/services/api/endpoints"
import { DEMO_TEAMS, DEMO_PROJECTS } from "@/services/demoData"
import { formatDate, getInitials } from "@/utils/formatters"
import { canManageTeam } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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

export function TeamDetailPage() {
  const { id } = useParams()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [team, setTeam] = React.useState(null)
  const [members, setMembers] = React.useState([])
  const [projects, setProjects] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")
  const [copied, setCopied] = React.useState(false)

  const loadTeam = React.useCallback(async () => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      const found = DEMO_TEAMS.find((t) => t.id === id) || DEMO_TEAMS[0]
      setTeam(found)
      setMembers(found.members || [])
      setProjects(DEMO_PROJECTS.filter((p) => p.team_id === found.id))
      setLoading(false)
      return
    }
    try {
      const [teamData, memberData, projData] = await Promise.all([
        teamsApi.get(id),
        teamsApi.getMembers(id),
        projectsApi.list({ team_id: id }),
      ])
      setTeam(teamData)
      setMembers(Array.isArray(memberData) ? memberData : memberData?.items || [])
      setProjects(Array.isArray(projData) ? projData : projData?.items || [])
    } catch (err) {
      setError(err?.message || "Failed to load team details.")
    } finally {
      setLoading(false)
    }
  }, [id, isDemoMode])

  React.useEffect(() => {
    loadTeam()
  }, [loadTeam])

  const isLeader = canManageTeam(team?.role)
  const joinCode = team?.invite_code ?? team?.invitation_code

  const handleCopyCode = () => {
    if (!joinCode) return
    navigator.clipboard.writeText(joinCode)
    setCopied(true)
    toast({ variant: "success", title: "Join code copied" })
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <PageLoadingSkeleton />
  if (error) return <ErrorState message={error} onRetry={loadTeam} />
  if (!team) {
    return (
      <EmptyState
        icon={Users}
        title="Team not found"
        description="You may not have access to this team or it no longer exists."
      />
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/teams"
          className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900"
        >
          <ArrowLeft className="size-3.5" />
          Back to Teams
        </Link>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
              {team.name}
            </h1>
            <p className="mt-0.5 text-xs text-neutral-500">
              {team.category || "Team"} • Leader: {team.leader_name || "—"}
            </p>
          </div>
          {joinCode && isLeader && (
            <Button variant="outline" size="sm" className="w-full bg-white sm:w-auto" onClick={handleCopyCode}>
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : `Code: ${joinCode}`}
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="members">Members ({members.length})</TabsTrigger>
          <TabsTrigger value="projects">Projects ({projects.length})</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>About this team</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-neutral-600 leading-relaxed">
                {team.description || "No team description provided."}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Team Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-500">Members</span>
                  <span className="font-medium text-neutral-900">{members.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Projects</span>
                  <span className="font-medium text-neutral-900">{projects.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">Created</span>
                  <span className="font-medium text-neutral-900">{formatDate(team.created_at)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="members">
          <Card>
            <CardHeader>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>
                Roles determine who can manage projects, connect repositories, and review findings.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {members.length === 0 ? (
                <div className="p-5 pt-0">
                  <EmptyState
                    icon={Users}
                    title="No members listed"
                    description="Share the team invitation code so teammates can join."
                  />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Member</TableHead>
                      <TableHead>GitHub Username</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Joined</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {members.map((m) => (
                      <TableRow key={m.id || m.github_username}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="size-7">
                              <AvatarImage src={m.avatar_url} alt={m.full_name} />
                              <AvatarFallback className="text-[10px]">
                                {getInitials(m.full_name || m.github_username)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium text-neutral-900">
                              {m.full_name || m.github_username}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-neutral-600">
                          @{m.github_username || "—"}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={m.role} />
                        </TableCell>
                        <TableCell className="text-xs text-neutral-500">
                          {formatDate(m.joined_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="projects">
          {projects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No projects in this team"
              description="Team leaders can create projects from the Projects page."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {projects.map((p) => (
                <Card key={p.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <StatusBadge status={p.status} />
                      <span className="text-xs text-neutral-500">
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
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>Team Activity</CardTitle>
              <CardDescription>
                Project-level commit, pull request, and task activity is tracked inside each project workspace.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {projects.length > 0 ? (
                <div className="space-y-2">
                  {projects.map((p) => (
                    <Link
                      key={p.id}
                      to={`/projects/${p.id}/analytics`}
                      className="flex items-center justify-between rounded-lg border border-neutral-200 p-3 text-xs hover:bg-neutral-50"
                    >
                      <span className="font-medium text-neutral-900">{p.title}</span>
                      <span className="text-neutral-500">View collaboration activity →</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={FolderKanban}
                  title="No project activity yet"
                  description="Create a project and connect a repository to view recorded activity."
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Team Join Code & Settings</CardTitle>
              <CardDescription>
                {isLeader
                  ? "Share this code with your teammates so they can join."
                  : "Only the Team Leader can view the join code or modify team settings."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {isLeader && joinCode ? (
                <div className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-neutral-900">Team Join Code</p>
                    <p className="mt-0.5 break-all font-mono text-base font-semibold text-neutral-800">
                      {joinCode}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className="w-full bg-white sm:w-auto" onClick={handleCopyCode}>
                    {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-neutral-500">
                  Contact your Team Leader if you need to share the team join code.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
