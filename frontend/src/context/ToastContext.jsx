import * as React from "react"
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react"
import { cn } from "@/lib/utils"

const ToastContext = React.createContext(null)

let toastCounter = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = React.useState([])

  const dismiss = React.useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = React.useCallback(
    ({ title, description, variant = "default", duration = 4200 }) => {
      const id = ++toastCounter
      setToasts((prev) => [...prev, { id, title, description, variant }])
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration)
      }
      return id
    },
    [dismiss]
  )

  const value = React.useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-[100] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-3xl border bg-surface p-4 shadow-warm transition-all duration-200",
              item.variant === "error"
                ? "border-red-200"
                : item.variant === "success"
                  ? "border-emerald-200"
                  : "border-neutral-200"
            )}
          >
            <div className="mt-0.5 shrink-0">
              {item.variant === "error" ? (
                <AlertCircle className="size-4 text-red-600" />
              ) : item.variant === "success" ? (
                <CheckCircle2 className="size-4 text-emerald-600" />
              ) : (
                <Info className="size-4 text-neutral-600" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              {item.title && (
                <p className="text-xs font-semibold text-neutral-900">{item.title}</p>
              )}
              {item.description && (
                <p className="mt-0.5 text-xs text-neutral-500 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return ctx
}
