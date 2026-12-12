import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Check, ArrowLeft, ArrowRight, Users, UserPlus, LayoutDashboard } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { authApi, teamsApi } from "@/services/api/endpoints"
import { Logo } from "@/components/common/Logo"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const STEPS = [
  { id: 1, label: "Profile" },
  { id: 2, label: "Team Setup" },
  { id: 3, label: "Complete" },
]

export function OnboardingPage() {
  const { user, updateUser } = useAuth()
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [step, setStep] = React.useState(1)
  const [submitting, setSubmitting] = React.useState(false)
  const [errors, setErrors] = React.useState({})

  const [profile, setProfile] = React.useState({
    full_name: user?.full_name || "",
    college: user?.college || "",
    department: user?.department || "",
    academic_year: user?.academic_year || "",
    role: user?.role || "member",
  })

  const [teamOption, setTeamOption] = React.useState("create") // "create" | "join" | "explore"
  const [newTeam, setNewTeam] = React.useState({
    name: "",
    description: "",
    category: "Academic Capstone",
  })
  const [inviteCode, setInviteCode] = React.useState("")
  const [createdTeam, setCreatedTeam] = React.useState(null)

  const validateStep1 = () => {
    const nextErrors = {}
    if (!profile.full_name.trim()) nextErrors.full_name = "Full name is required."
    if (!profile.college.trim()) nextErrors.college = "College or organization name is required."
    if (!profile.department.trim()) nextErrors.department = "Department is required."
    if (!profile.academic_year.trim()) nextErrors.academic_year = "Academic year or semester is required."
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const validateStep2 = () => {
    const nextErrors = {}
    if (teamOption === "create" && !newTeam.name.trim()) {
      nextErrors.team_name = "Team name is required."
    }
    if (teamOption === "join" && !inviteCode.trim()) {
      nextErrors.invite_code = "Invitation code is required."
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSaveProfileAndContinue = async () => {
    if (!validateStep1()) return
    setSubmitting(true)
    try {
      if (!isDemoMode) {
        try {
          await authApi.updateProfile({ ...profile, onboarded: true })
        } catch (err) {
          // If backend profile update endpoint is not yet exposed, keep local state and inform user
          if (err?.status !== 404 && err?.status !== 405) {
            throw err
          }
        }
      }
      updateUser({ ...profile, onboarded: true })
      setStep(2)
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not save profile",
        description: err?.message || "Please try again.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleCompleteTeamSetup = async () => {
    if (!validateStep2()) return
    setSubmitting(true)
    try {
      if (teamOption === "create") {
        if (isDemoMode) {
          setCreatedTeam({
            name: newTeam.name,
            invitation_code: "DEMO-2026-NEW",
          })
        } else {
          const team = await teamsApi.create({
            name: newTeam.name.trim(),
            description: newTeam.description.trim(),
            category: newTeam.category,
          })
          setCreatedTeam(team)
        }
      } else if (teamOption === "join") {
        if (!isDemoMode) {
          const joined = await teamsApi.join({ invite_code: inviteCode.trim() })
          setCreatedTeam(joined)
        } else {
          setCreatedTeam({ name: "Joined Sample Team", invite_code: inviteCode.trim() })
        }
      }
      setStep(3)
    } catch (err) {
      toast({
        variant: "error",
        title: "Team setup failed",
        description: err?.message || "Please verify your details and try again.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-dvh bg-[#F7F7F7] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between sm:mb-8">
          <Logo />
          <span className="text-xs text-neutral-500">Workspace Setup</span>
        </div>

        {/* Progress Indicator */}
        <div className="mb-6 flex items-center justify-between">
          {STEPS.map((s, idx) => {
            const isCompleted = step > s.id
            const isCurrent = step === s.id
            return (
              <div key={s.id} className="flex flex-1 items-center last:flex-none">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                      isCompleted
                        ? "border-neutral-900 bg-neutral-900 text-white"
                        : isCurrent
                          ? "border-neutral-900 bg-white text-neutral-900"
                          : "border-neutral-300 bg-white text-neutral-400"
                    }`}
                  >
                    {isCompleted ? <Check className="size-3.5" /> : s.id}
                  </div>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap sm:text-xs ${
                      isCurrent || isCompleted ? "text-neutral-900" : "text-neutral-400"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 && (
                  <div className="mx-1.5 h-px flex-1 bg-neutral-200 sm:mx-3" />
                )}
              </div>
            )
          })}
        </div>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Complete your profile</CardTitle>
              <CardDescription>
                Help your teammates and faculty reviewers identify you across projects. You can edit these details later in Settings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="full_name">Full Name</Label>
                <Input
                  id="full_name"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                  placeholder="e.g. Arjun Mehta"
                />
                {errors.full_name && <p className="text-xs text-red-600">{errors.full_name}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="college">College / Organization</Label>
                <Input
                  id="college"
                  value={profile.college}
                  onChange={(e) => setProfile({ ...profile, college: e.target.value })}
                  placeholder="e.g. National Institute of Engineering"
                />
                {errors.college && <p className="text-xs text-red-600">{errors.college}</p>}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={profile.department}
                    onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                    placeholder="e.g. Computer Science"
                  />
                  {errors.department && <p className="text-xs text-red-600">{errors.department}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="academic_year">Academic Year / Semester</Label>
                  <Input
                    id="academic_year"
                    value={profile.academic_year}
                    onChange={(e) => setProfile({ ...profile, academic_year: e.target.value })}
                    placeholder="e.g. Semester 7"
                  />
                  {errors.academic_year && (
                    <p className="text-xs text-red-600">{errors.academic_year}</p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="role">Preferred Role</Label>
                <Select
                  value={profile.role}
                  onValueChange={(val) => setProfile({ ...profile, role: val })}
                >
                  <SelectTrigger id="role">
                    <SelectValue placeholder="Select a role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="team_leader">Team Leader</SelectItem>
                    <SelectItem value="member">Team Member</SelectItem>
                    <SelectItem value="faculty">Faculty / Reviewer</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveProfileAndContinue} disabled={submitting}>
                  {submitting ? "Saving..." : "Continue"}
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Set up your team</CardTitle>
              <CardDescription>
                Create a new project team, join an existing team with an invitation code, or head straight to the dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-2.5 sm:grid-cols-3">
                {[
                  { id: "create", label: "Create Team", icon: Users },
                  { id: "join", label: "Join with Code", icon: UserPlus },
                  { id: "explore", label: "Explore First", icon: LayoutDashboard },
                ].map((opt) => {
                  const Icon = opt.icon
                  const selected = teamOption === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTeamOption(opt.id)
                        setErrors({})
                      }}
                      className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        selected
                          ? "border-neutral-900 bg-neutral-50"
                          : "border-neutral-200 bg-white hover:bg-neutral-50"
                      }`}
                    >
                      <Icon className="size-4 text-neutral-800" />
                      <span className="text-xs font-semibold text-neutral-900">{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              {teamOption === "create" && (
                <div className="space-y-4 rounded-xl border border-neutral-200 bg-neutral-50/60 p-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="team_name">Team Name</Label>
                    <Input
                      id="team_name"
                      value={newTeam.name}
                      onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                      placeholder="e.g. Capstone Systems Group"
                    />
                    {errors.team_name && <p className="text-xs text-red-600">{errors.team_name}</p>}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="team_category">Project Category</Label>
                    <Select
                      value={newTeam.category}
                      onValueChange={(val) => setNewTeam({ ...newTeam, category: val })}
                    >
                      <SelectTrigger id="team_category">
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
                    <Label htmlFor="team_description">Description</Label>
                    <Textarea
                      id="team_description"
                      value={newTeam.description}
                      onChange={(e) => setNewTeam({ ...newTeam, description: e.target.value })}
                      placeholder="Brief overview of your team's goals..."
                    />
                  </div>
                </div>
              )}

              {teamOption === "join" && (
                <div className="space-y-2 rounded-xl border border-neutral-200 bg-neutral-50/60 p-4">
                  <Label htmlFor="invite_code">Team Invitation Code</Label>
                  <Input
                    id="invite_code"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="e.g. CAP-2026-84A"
                  />
                  {errors.invite_code && (
                    <p className="text-xs text-red-600">{errors.invite_code}</p>
                  )}
                  <p className="text-[11px] text-neutral-500">
                    Ask your team leader for the unique invitation code generated in Team Settings.
                  </p>
                </div>
              )}

              {teamOption === "explore" && (
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/60 p-4 text-xs text-neutral-600 leading-relaxed">
                  You can explore the CollabTrace workspace now and create or join a team later from the <strong>My Teams</strong> page.
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                <Button variant="outline" className="w-full sm:w-auto" onClick={() => setStep(1)} disabled={submitting}>
                  <ArrowLeft className="size-4" />
                  Back
                </Button>
                <Button className="w-full sm:w-auto" onClick={handleCompleteTeamSetup} disabled={submitting}>
                  {submitting ? "Completing..." : "Finish Setup"}
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-neutral-900 text-white">
                <Check className="size-5" />
              </div>
              <CardTitle className="text-lg">You are ready to begin</CardTitle>
              <CardDescription>
                {createdTeam?.name
                  ? `Your team "${createdTeam.name}" is configured.`
                  : "Your profile is saved and your workspace is ready."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              {(createdTeam?.invite_code ?? createdTeam?.invitation_code) && (
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-xs">
                  <p className="text-neutral-500">Team Join Code</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-neutral-900">
                    {createdTeam.invite_code ?? createdTeam.invitation_code}
                  </p>
                </div>
              )}
              <Button className="w-full" onClick={() => navigate("/dashboard", { replace: true })}>
                Go to Dashboard
                <ArrowRight className="size-4" />
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
