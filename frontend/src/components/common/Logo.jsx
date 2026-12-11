import { cn } from "@/lib/utils"

export function Logo({ className, showWordmark = true, size = "default" }) {
  const iconSize = size === "sm" ? "size-6" : size === "lg" ? "size-8" : "size-7"
  const textSize = size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-base"

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-lg bg-neutral-900 text-white",
          iconSize
        )}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <circle cx="6" cy="6" r="2.2" />
          <circle cx="18" cy="6" r="2.2" />
          <circle cx="12" cy="18" r="2.2" />
          <path d="M7.8 7.4L11 16" />
          <path d="M16.2 7.4L13 16" />
          <path d="M8.2 6h7.6" />
        </svg>
      </div>
      {showWordmark && (
        <span className={cn("font-semibold tracking-tight text-neutral-900", textSize)}>
          CollabTrace
        </span>
      )}
    </div>
  )
}
