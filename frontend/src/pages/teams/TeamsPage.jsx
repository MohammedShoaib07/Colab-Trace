import * as React from "react"
import { Link } from "react-router-dom"
import { Users, Plus, UserPlus, ArrowRight, FolderKanban } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { teamsApi } from "@/services/api/endpoints"
import { DEMO_TEAMS } from "@/services/demoData"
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
import { SearchInput } from "@/components/common/SearchInput"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"

export function TeamsPage() {
  const { user } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [teams, setTeams] = React.useState([])
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")
  const [search, setSearch] = React.useState("")

  const [createOpen, setCreateOpen] = React.useState(false)
  const [joinOpen, setJoinOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  const [form, setForm] = React.useState({
    name: "",
    description: "",
    category: "Academic Capstone",
  })
  const [inviteCode, setInviteCode] = React.useState("")

  const loadTeams = React.useCallback(async () => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setTeams(DEMO_TEAMS)
      setLoading(false)
      return
    }
    try {
      const res = await teamsApi.list()
      setTeams(Array.isArray(res) ? res : res?.items || [])
    } catch (err) {
      setError(err?.message || "Failed to load teams.")
    } finally {
      setLoading(false)
    }
  }, [isDemoMode])

  React.useEffect(() => {
    loadTeams()
  }, [loadTeams])

  const filteredTeams = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return teams
    return teams.filter(
      (t) =>
        t.name?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.category?.toLowerCase().includes(q)
    )
  }, [teams, search])

  const handleCreateTeam = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setSubmitting(true)
    try {
      if (isDemoMode) {
        const created = {
          id: `team-${Date.now()}`,
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
          leader_name: user?.full_name || "You",
          member_count: 1,
          project_count: 0,
          invitation_code: `DEMO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          members: [],
        }
        setTeams((prev) => [created, ...prev])
      } else {
        const created = await teamsApi.create({
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
        })
        setTeams((prev) => [created, ...prev])
      }
      toast({ variant: "success", title: "Team created" })
      setForm({ name: "", description: "", category: "Academic Capstone" })
      setCreateOpen(false)
    } catch (err) {
      toast({
        variant: "error",
        title: "Failed to create team",
        description: err?.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleJoinTeam = async (e) => {
    e.preventDefault()
    if (!inviteCode.trim()) return
    setSubmitting(true)
    try {
      if (isDemoMode) {
        toast({
          variant: "success",
          title: "Joined team (Demo)",
          description: `Applied invitation code ${inviteCode.trim()}.`,
        })
      } else {
        await teamsApi.join({ invitation_code: inviteCode.trim() })
        toast({ variant: "success", title: "Successfully joined team" })
        await loadTeams()
      }
      setInviteCode("")
      setJoinOpen(false)
    } catch (err) {
      toast({
        variant: "error",
        title: "Unable to join team",
        description: err?.message || "Verify the invitation code and try again.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageLoadingSkeleton />

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">My Teams</h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Organize project teams, manage invitations, and collaborate across coursework or engineering groups.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button variant="outline" size="sm" className="flex-1 bg-white sm:flex-none" onClick={() => setJoinOpen(true)}>
            <UserPlus className="size-3.5" />
            Join Team
          </Button>
          <Button size="sm" className="flex-1 sm:flex-none" onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" />
            Create Team
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadTeams} />}

      <div className="flex items-center justify-between gap-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search teams by name or category..."
          className="w-full max-w-sm"
        />
      </div>

      {filteredTeams.length === 0 ? (
        <EmptyState
          icon={Users}
          title={teams.length === 0 ? "No teams created yet" : "No matching teams"}
          description={
            teams.length === 0
              ? "Create a new team to start organizing projects, or join an existing team using an invitation code."
              : "Try adjusting your search query."
          }
          actionLabel="Create Team"
          onAction={() => setCreateOpen(true)}
          secondaryActionLabel="Join with Code"
          onSecondaryAction={() => setJoinOpen(true)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTeams.map((team) => (
            <Card key={team.id} className="flex flex-col justify-between transition-colors hover:border-neutral-300">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="outline">{team.category || "Project Team"}</Badge>
                  <span className="text-[11px] text-neutral-500">
                    {team.member_count ?? team.members?.length ?? 0} members
                  </span>
                </div>
                <CardTitle className="mt-2 text-base">
                  <Link to={`/teams/${team.id}`} className="hover:underline">
                    {team.name}
                  </Link>
                </CardTitle>
                <CardDescription className="line-clamp-2 text-xs leading-relaxed">
                  {team.description || "No description provided."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between border-t border-neutral-100 pt-4 text-xs text-neutral-600">
                <div className="space-y-0.5">
                  <p>
                    Leader: <span className="font-medium text-neutral-900">{team.leader_name || "—"}</span>
                  </p>
                  <p className="flex items-center gap-1 text-[11px] text-neutral-500">
                    <FolderKanban className="size-3" />
                    {team.project_count ?? 0} projects
                  </p>
                </div>
                <Button variant="ghost" size="xs" asChild>
                  <Link to={`/teams/${team.id}`}>
                    Open
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Team Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a New Team</DialogTitle>
            <DialogDescription>
              You will be assigned as the Team Leader and receive an invitation code to share with members.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTeam} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="create-team-name">Team Name</Label>
              <Input
                id="create-team-name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Capstone Systems Group"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="create-team-cat">Project Category</Label>
              <Select
                value={form.category}
                onValueChange={(val) => setForm({ ...form, category: val })}
              >
                <SelectTrigger id="create-team-cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Academic Capstone">Academic Capstone</SelectItem>
                  <SelectItem value="Coursework">Coursework</SelectItem>
                  <SelectItem value="Research Lab">Research Lab</SelectItem>
                  <SelectItem value="Software Engineering">Software Engineering</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="create-team-desc">Description</Label>
              <Textarea
                id="create-team-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your team's project focus..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create Team"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Join Team Dialog */}
      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Join an Existing Team</DialogTitle>
            <DialogDescription>
              Enter the unique invitation code shared by your team leader.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleJoinTeam} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="join-code">Invitation Code</Label>
              <Input
                id="join-code"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="e.g. CAP-2026-84A"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setJoinOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Joining..." : "Join Team"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
