import * as React from "react"
import { Link } from "react-router-dom"
import { Bell, Check } from "lucide-react"
import { useDemoMode } from "@/context/DemoModeContext"
import { useToast } from "@/context/ToastContext"
import { notificationsApi } from "@/services/api/endpoints"
import { DEMO_NOTIFICATIONS } from "@/services/demoData"
import { formatRelativeTime } from "@/utils/formatters"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import { PageLoadingSkeleton } from "@/components/common/LoadingState"

export function NotificationsPage() {
  const { isDemoMode } = useDemoMode()
  const { toast } = useToast()

  const [notifications, setNotifications] = React.useState([])
  const [filter, setFilter] = React.useState("all") // "all" | "unread"
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState("")

  const loadNotifications = React.useCallback(async () => {
    setLoading(true)
    setError("")
    if (isDemoMode) {
      setNotifications(DEMO_NOTIFICATIONS)
      setLoading(false)
      return
    }
    try {
      const res = await notificationsApi.list()
      setNotifications(Array.isArray(res) ? res : res?.items || [])
    } catch (err) {
      setError(err?.message || "Failed to load notifications.")
    } finally {
      setLoading(false)
    }
  }, [isDemoMode])

  React.useEffect(() => {
    loadNotifications()
  }, [loadNotifications])

  const handleMarkRead = async (id) => {
    try {
      if (!isDemoMode) {
        await notificationsApi.markRead(id)
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      )
    } catch (err) {
      toast({ variant: "error", title: "Could not mark as read", description: err?.message })
    }
  }

  const visible = React.useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.read)
    return notifications
  }, [notifications, filter])

  if (loading) return <PageLoadingSkeleton />

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">Notifications</h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Team invitations, task updates, repository sync status, and anomaly review alerts.
          </p>
        </div>

        <div className="flex w-full rounded-lg border border-neutral-200 bg-white p-0.5 text-xs sm:w-auto">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`flex-1 rounded-md px-3 py-1.5 font-medium cursor-pointer sm:flex-none sm:py-1 ${
              filter === "all" ? "bg-neutral-900 text-white" : "text-neutral-600"
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`flex-1 rounded-md px-3 py-1.5 font-medium cursor-pointer sm:flex-none sm:py-1 ${
              filter === "unread" ? "bg-neutral-900 text-white" : "text-neutral-600"
            }`}
          >
            Unread ({notifications.filter((n) => !n.read).length})
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadNotifications} />}

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications"
          description={
            filter === "unread"
              ? "You have read all your notifications."
              : "Activity alerts from your teams and projects will appear here."
          }
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-neutral-100 p-0">
            {visible.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                  !item.read ? "bg-neutral-50/70" : "bg-white"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!item.read && <Badge variant="default">New</Badge>}
                    <p className="text-sm font-medium text-neutral-900">{item.title}</p>
                    <span className="text-[11px] text-neutral-400">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600">{item.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.link && (
                    <Button variant="outline" size="xs" asChild className="bg-white">
                      <Link to={item.link}>Open</Link>
                    </Button>
                  )}
                  {!item.read && (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => handleMarkRead(item.id)}
                    >
                      <Check className="size-3.5" />
                      Mark read
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
