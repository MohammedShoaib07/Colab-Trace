import * as React from "react"
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom"
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  Bell,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Search,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/context/AuthContext"
import { useDemoMode } from "@/context/DemoModeContext"
import { notificationsApi } from "@/services/api/endpoints"
import { DEMO_NOTIFICATIONS } from "@/services/demoData"
import { getInitials } from "@/utils/formatters"
import { normalizeRole } from "@/utils/permissions"
import { Logo } from "@/components/common/Logo"
import { DemoBanner } from "@/components/common/DemoBanner"
import { StatusBadge } from "@/components/common/StatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const NAV_ITEMS = [
  { label: "Overview", to: "/dashboard", icon: LayoutDashboard, roles: "all" },
  { label: "My Teams", to: "/teams", icon: Users, roles: "all" },
  { label: "Projects", to: "/projects", icon: FolderKanban, roles: "all" },
  { label: "Notifications", to: "/notifications", icon: Bell, roles: "all", hasBadge: true },
]

function buildBreadcrumbs(pathname) {
  const parts = pathname.split("/").filter(Boolean)
  const labelMap = {
    dashboard: "Overview",
    teams: "My Teams",
    projects: "Projects",
    repository: "Repository",
    tasks: "Tasks",
    analytics: "Analytics",
    anomalies: "Anomalies",
    reports: "Reports",
    notifications: "Notifications",
    settings: "Settings",
  }

  return parts.map((segment, index) => {
    const path = "/" + parts.slice(0, index + 1).join("/")
    const label = labelMap[segment] || segment
    return { label, path, isLast: index === parts.length - 1 }
  })
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const { isDemoMode } = useDemoMode()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false)
  const [globalQuery, setGlobalQuery] = React.useState("")
  const [unreadCount, setUnreadCount] = React.useState(0)

  const userRole = user?.role ? normalizeRole(user.role) : null

  const visibleNav = NAV_ITEMS

  React.useEffect(() => {
    let active = true
    async function loadNotifications() {
      if (isDemoMode) {
        setUnreadCount(DEMO_NOTIFICATIONS.filter((n) => !n.read).length)
        return
      }
      try {
        const res = await notificationsApi.list()
        const list = Array.isArray(res) ? res : res?.items || []
        if (active) {
          setUnreadCount(list.filter((n) => !n.read).length)
        }
      } catch {
        // Silently keep 0 if notifications endpoint unavailable
      }
    }
    loadNotifications()
    return () => {
      active = false
    }
  }, [isDemoMode, location.pathname])

  React.useEffect(() => {
    setMobileOpen(false)
    setMobileSearchOpen(false)
  }, [location.pathname])

  const breadcrumbs = React.useMemo(
    () => buildBreadcrumbs(location.pathname),
    [location.pathname]
  )

  const handleGlobalSearch = (e) => {
    e.preventDefault()
    if (!globalQuery.trim()) return
    setMobileSearchOpen(false)
    navigate(`/projects?q=${encodeURIComponent(globalQuery.trim())}`)
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-neutral-50/70">
      <div className="flex h-14 items-center justify-between border-b border-neutral-200 px-4">
        <Link to="/dashboard" className="focus:outline-none">
          <Logo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-neutral-500 hover:bg-neutral-200/70 lg:hidden cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav aria-label="Primary Sidebar Navigation" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-2.5 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
          Workspace
        </p>
        {visibleNav.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-white text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-neutral-200/80"
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                )
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.hasBadge && unreadCount > 0 && (
                <span className="rounded-full bg-neutral-900 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="border-t border-neutral-200 p-3 space-y-1">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
              isActive
                ? "bg-white text-neutral-900 shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-neutral-200/80"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            )
          }
        >
          <Settings className="size-4 shrink-0" />
          <span>Settings</span>
        </NavLink>
        <div className="flex items-center gap-2.5 rounded-lg bg-white p-2.5 ring-1 ring-neutral-200/80">
          <Avatar className="size-8">
            <AvatarImage src={user?.avatar_url} alt={user?.full_name || user?.github_username} />
            <AvatarFallback>{getInitials(user?.full_name || user?.github_username)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-neutral-900">
              {user?.full_name || user?.github_username || "Signed-in User"}
            </p>
            <p className="truncate text-[11px] text-neutral-500">
              @{user?.github_username || "github"}
            </p>
          </div>
          {userRole && <StatusBadge status={userRole} className="hidden sm:inline-flex" />}
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-dvh flex-col bg-white text-neutral-900">
      <DemoBanner />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-neutral-200 lg:block">
          <div className="sticky top-0 h-dvh">{sidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-neutral-950/30"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 h-dvh w-72 max-w-[85dvw] border-r border-neutral-200 bg-white pb-[env(safe-area-inset-bottom,0px)] shadow-xl">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
            <div className="flex h-14 items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="lg:hidden"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                >
                  <Menu className="size-4" />
                </Button>
                <span className="truncate text-sm font-semibold text-neutral-900 sm:hidden">
                  {breadcrumbs[breadcrumbs.length - 1]?.label || "CollabTrace"}
                </span>
                <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-xs sm:flex">
                {breadcrumbs.map((crumb, idx) => (
                  <React.Fragment key={crumb.path}>
                    {idx > 0 && <ChevronRight className="size-3.5 text-neutral-400" />}
                    {crumb.isLast ? (
                      <span className="font-medium text-neutral-900">{crumb.label}</span>
                    ) : (
                      <Link
                        to={crumb.path}
                        className="text-neutral-500 transition-colors hover:text-neutral-900"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                ))}
              </nav>
              </div>

              <div className="flex items-center gap-2 sm:gap-2.5">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="md:hidden"
                  onClick={() => setMobileSearchOpen((prev) => !prev)}
                  aria-label="Toggle project search"
                  aria-expanded={mobileSearchOpen}
                >
                  <Search className="size-4" />
                </Button>
                <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Search projects..."
                  aria-label="Search projects"
                  className="h-8 w-52 rounded-lg border border-neutral-200 bg-neutral-50 pl-8 pr-3 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
                />
              </form>

              <Link
                to="/notifications"
                className="relative inline-flex size-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-900"
                aria-label="Notifications"
              >
                <Bell className="size-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-neutral-900 text-[10px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-neutral-900/15"
                    aria-label="User menu"
                  >
                    <Avatar className="size-6">
                      <AvatarImage src={user?.avatar_url} alt={user?.full_name} />
                      <AvatarFallback className="text-[10px]">
                        {getInitials(user?.full_name || user?.github_username)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline">{user?.full_name || user?.github_username}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span>{user?.full_name || "User"}</span>
                      <span className="text-[11px] font-normal text-neutral-500">
                        {user?.email || (user?.github_username ? `@${user.github_username}` : "")}
                      </span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/settings")}>
                    <Settings className="size-3.5" />
                    Profile & Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/onboarding")}>
                    <Users className="size-3.5" />
                    Team Setup
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600 focus:text-red-700">
                    <LogOut className="size-3.5" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            </div>
            {mobileSearchOpen && (
              <form
                onSubmit={handleGlobalSearch}
                className="border-t border-neutral-100 px-3 py-2 md:hidden"
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="search"
                    value={globalQuery}
                    onChange={(e) => setGlobalQuery(e.target.value)}
                    placeholder="Search projects..."
                    aria-label="Search projects"
                    autoFocus
                    className="h-9 w-full rounded-lg border border-neutral-200 bg-neutral-50 pl-8 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:bg-white focus:outline-none"
                  />
                </div>
              </form>
            )}
          </header>

          <main className="flex-1 bg-[#F7F7F7]/60 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
