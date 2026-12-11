import { AlertCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function ErrorState({
  title = "Unable to load data",
  message = "An unexpected error occurred while communicating with the server.",
  onRetry,
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50/60 p-4 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
        <div>
          <h4 className="text-sm font-medium text-neutral-900">{title}</h4>
          <p className="mt-0.5 text-xs text-neutral-600">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry} className="shrink-0 bg-white">
          <RefreshCw className="size-3.5" />
          Retry
        </Button>
      )}
    </div>
  )
}
