import * as React from "react"
import { Link } from "react-router-dom"
import { Users, Plus, UserPlus, ArrowRight, FolderKanban, Copy, Check } from "lucide-react"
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
  const [createdTeam, setCreatedTeam] = React.useState(null)
  const [copied, setCopied] = React.useState(false)
  const [joinError, setJoinError] = React.useState("")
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
      let createdTeamData
      if (isDemoMode) {
        createdTeamData = {
          id: `team-${Date.now()}`,
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
          leader_name: user?.full_name || "You",
          member_count: 1,
          project_count: 0,
          invite_code: Math.random().toString(16).slice(2, 10),
          members: [],
        }
        setTeams((prev) => [createdTeamData, ...prev])
      } else {
        const res = await teamsApi.create({
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
        })
        createdTeamData = {
          id: res.id,
          name: res.name || form.name.trim(),
          description: form.description.trim(),
          category: form.category,
          role: "leader",
          invite_code: res.invite_code ?? res.invitation_code,
        }
        setTeams((prev) => [createdTeamData, ...prev])
      }
      toast({ variant: "success", title: "Team created" })
      setForm({ name: "", description: "", category: "Academic Capstone" })
      setCreateOpen(false)
      setCopied(false)
      setCreatedTeam(createdTeamData)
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

  const handleCopyCreatedCode = () => {
    const code = createdTeam?.invite_code ?? createdTeam?.invitation_code
    if (!code) return
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleJoinTeam = async (e) => {
    e.preventDefault()
    const trimmed = inviteCode.trim()
    if (!trimmed) {
      setJoinError("Please enter an invitation code.")
      return
    }
    setJoinError("")
    setSubmitting(true)
    try {
      if (isDemoMode) {
        toast({
          variant: "success",
          title: "Joined team (Demo)",
          description: `Applied invitation code ${trimmed}.`,
        })
      } else {
        const joined = await teamsApi.join({ invite_code: trimmed })
        toast({
          variant: "success",
          title: joined?.name ? `Joined ${joined.name}` : "Successfully joined team",
        })
        await loadTeams()
      }
      setInviteCode("")
      setJoinOpen(false)
    } catch (err) {
      const msg = err?.message || "Invalid invitation code"
      setJoinError(msg)
      toast({
        variant: "error",
        title: "Unable to join team",
        description: msg,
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
              You will be assigned as the Team Leader and receive a unique join code to share with teammates.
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

      {/* Team Created Join Code Dialog */}
      <Dialog open={Boolean(createdTeam)} onOpenChange={(open) => !open && setCreatedTeam(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Team Created: {createdTeam?.name}</DialogTitle>
            <DialogDescription>
              Share this code with your teammates so they can join.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-5 text-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              Team Join Code
            </span>
            <p className="break-all font-mono text-2xl font-bold tracking-wider text-neutral-900">
              {createdTeam?.invite_code ?? createdTeam?.invitation_code}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full bg-white sm:w-auto"
              onClick={handleCopyCreatedCode}
            >
              {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy Code"}
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" className="w-full sm:w-auto" onClick={() => setCreatedTeam(null)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Join Team Dialog */}
      <Dialog
        open={joinOpen}
        onOpenChange={(open) => {
          setJoinOpen(open)
          if (!open) setJoinError("")
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Join an Existing Team</DialogTitle>
            <DialogDescription>
              Enter the unique join code shared by your team leader.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleJoinTeam} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="join-code">Join Code</Label>
              <Input
                id="join-code"
                required
                value={inviteCode}
                onChange={(e) => {
                  setInviteCode(e.target.value)
                  if (joinError) setJoinError("")
                }}
                placeholder="e.g. a1b2c3d4"
              />
              {joinError && <p className="text-xs text-red-600">{joinError}</p>}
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
