import { Badge } from "@/components/ui/badge"

const STATUS_MAP = {
  // Project statuses
  planning: { label: "Planning", variant: "secondary" },
  active: { label: "Active", variant: "success" },
  under_review: { label: "Under Review", variant: "warning" },
  "under review": { label: "Under Review", variant: "warning" },
  completed: { label: "Completed", variant: "default" },

  // Task statuses
  todo: { label: "To Do", variant: "secondary" },
  "to do": { label: "To Do", variant: "secondary" },
  in_progress: { label: "In Progress", variant: "info" },
  "in progress": { label: "In Progress", variant: "info" },
  review: { label: "Review", variant: "warning" },

  // Priorities
  low: { label: "Low", variant: "secondary" },
  medium: { label: "Medium", variant: "outline" },
  high: { label: "High", variant: "warning" },
  critical: { label: "Critical", variant: "destructive" },

  // Sync statuses
  synced: { label: "Synced", variant: "success" },
  success: { label: "Synced", variant: "success" },
  syncing: { label: "Syncing", variant: "info" },
  pending: { label: "Pending", variant: "warning" },
  failed: { label: "Sync Failed", variant: "destructive" },
  error: { label: "Error", variant: "destructive" },

  // Anomaly review statuses
  new: { label: "New", variant: "warning" },
  resolved: { label: "Resolved", variant: "success" },
  dismissed: { label: "Dismissed", variant: "secondary" },

  // Roles
  team_leader: { label: "Team Leader", variant: "default" },
  leader: { label: "Team Leader", variant: "default" },
  member: { label: "Member", variant: "secondary" },
  faculty: { label: "Faculty / Reviewer", variant: "outline" },
  reviewer: { label: "Faculty / Reviewer", variant: "outline" },
}

export function StatusBadge({ status, className }) {
  const key = String(status || "").toLowerCase().trim()
  const config = STATUS_MAP[key] || {
    label: status || "Unknown",
    variant: "secondary",
  }

  return (
    <Badge variant={config.variant} className={className}>
      {config.label}
    </Badge>
  )
}
