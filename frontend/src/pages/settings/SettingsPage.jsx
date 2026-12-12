import * as React from "react"
import { useNavigate } from "react-router-dom"
import { LogOut, ShieldCheck } from "lucide-react"
import { GithubIcon } from "@/components/common/GithubIcon"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { authApi } from "@/services/api/endpoints"
import { getInitials } from "@/utils/formatters"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { StatusBadge } from "@/components/common/StatusBadge"

export function SettingsPage() {
  const { user, updateUser, logout } = useAuth()
  const { isDemoMode, enableDemoMode, disableDemoMode } = useDemoMode()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = React.useState({
    full_name: user?.full_name || "",
    email: user?.email || "",
    college: user?.college || "",
    department: user?.department || "",
    academic_year: user?.academic_year || "",
  })
  const [saving, setSaving] = React.useState(false)

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (!isDemoMode) {
        try {
          await authApi.updateProfile(form)
        } catch (err) {
          if (err?.status !== 404 && err?.status !== 405) throw err
        }
      }
      updateUser(form)
      toast({ variant: "success", title: "Profile updated" })
    } catch (err) {
      toast({ variant: "error", title: "Failed to save profile", description: err?.message })
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
          Settings & Profile
        </h1>
        <p className="mt-0.5 text-xs text-neutral-500">
          Manage your academic profile, GitHub account connection, and workspace preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>
              Your name and academic details are shown to your team members and faculty reviewers.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-4 pb-2">
                <Avatar className="size-12">
                  <AvatarImage src={user?.avatar_url} alt={user?.full_name} />
                  <AvatarFallback>{getInitials(user?.full_name || user?.github_username)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    {user?.full_name || user?.github_username}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-xs text-neutral-500">
                      {user?.github_username ? `@${user.github_username}` : "—"}
                    </span>
                    {user?.role && <StatusBadge status={user.role} />}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-name">Full Name</Label>
                  <Input
                    id="set-name"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-email">Email</Label>
                  <Input
                    id="set-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-college">College / Organization</Label>
                <Input
                  id="set-college"
                  value={form.college}
                  onChange={(e) => setForm({ ...form, college: e.target.value })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-dept">Department</Label>
                  <Input
                    id="set-dept"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-year">Academic Year / Semester</Label>
                  <Input
                    id="set-year"
                    value={form.academic_year}
                    onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                  />
                </div>
              </div>

              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account & Session</CardTitle>
              <CardDescription>GitHub OAuth connection and security</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <div className="flex items-center gap-2.5">
                  <GithubIcon className="size-4 text-neutral-800" />
                  <div>
                    <p className="font-medium text-neutral-900">GitHub Connected</p>
                    <p className="text-neutral-500">@{user?.github_username || "—"}</p>
                  </div>
                </div>
                <StatusBadge status={isDemoMode ? "pending" : "synced"} />
              </div>

              <div className="flex items-start gap-2 text-neutral-600 leading-relaxed">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-neutral-700" />
                <span>
                  Sessions use backend-managed HttpOnly cookies. No OAuth tokens are stored in browser localStorage.
                </span>
              </div>

              <Button
                variant="outline"
                className="w-full text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={handleLogout}
              >
                <LogOut className="size-3.5" />
                Sign Out
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Demonstration Mode</CardTitle>
              <CardDescription>
                Toggle sample dataset for UI evaluation without a live backend.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-xs text-neutral-700">Enable sample data</span>
              <Switch
                checked={isDemoMode}
                onCheckedChange={(checked) =>
                  checked ? enableDemoMode() : disableDemoMode()
                }
                aria-label="Toggle demonstration mode"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
