import * as React from "react"
import { Link, useParams } from "react-router-dom"
import { Copy, Mail, FolderKanban, Users, ArrowLeft } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { teamsApi, projectsApi } from "@/services/api/endpoints"
import { DEMO_TEAMS, DEMO_PROJECTS } from "@/services/demoData"
import { formatDate, getInitials } from "@/utils/formatters"
import { canManageTeam } from "@/utils/permissions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [team, setTeam] = React.useState(null)
  const [members, setMembers] = React.useState([])
  const [projects, setProjects] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")
  const [inviteEmail, setInviteEmail] = React.useState("")
  const [inviting, setInviting] = React.useState(false)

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

  const isLeader =
    canManageTeam(user?.role) || (team?.leader_id && team.leader_id === user?.id)

  const handleCopyCode = () => {
    if (!team?.invitation_code) return
    navigator.clipboard.writeText(team.invitation_code)
    toast({ variant: "success", title: "Invitation code copied" })
  }

  const handleInvite = async (e) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setInviting(true)
    try {
      if (!isDemoMode) {
        await teamsApi.invite(id, { email: inviteEmail.trim() })
      }
      toast({
        variant: "success",
        title: "Invitation sent",
        description: `Invited ${inviteEmail.trim()} to ${team?.name}.`,
      })
      setInviteEmail("")
    } catch (err) {
      toast({
        variant: "error",
        title: "Invitation failed",
        description: err?.message,
      })
    } finally {
      setInviting(false)
    }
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
          {team.invitation_code && isLeader && (
            <Button variant="outline" size="sm" className="bg-white" onClick={handleCopyCode}>
              <Copy className="size-3.5" />
              Code: {team.invitation_code}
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
              <CardTitle>Team Invitations & Settings</CardTitle>
              <CardDescription>
                {isLeader
                  ? "Invite teammates by email or share your team invitation code."
                  : "Only the Team Leader can invite members or modify team settings."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {team.invitation_code && (
                <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 p-3.5">
                  <div>
                    <p className="text-xs font-medium text-neutral-900">Invitation Code</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-neutral-800">
                      {team.invitation_code}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className="bg-white" onClick={handleCopyCode}>
                    <Copy className="size-3.5" />
                    Copy
                  </Button>
                </div>
              )}

              {isLeader && (
                <form onSubmit={handleInvite} className="space-y-3">
                  <Label htmlFor="invite-email">Send Email Invitation</Label>
                  <div className="flex gap-2">
                    <Input
                      id="invite-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="teammate@university.edu"
                    />
                    <Button type="submit" disabled={inviting}>
                      <Mail className="size-3.5" />
                      {inviting ? "Sending..." : "Invite"}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
