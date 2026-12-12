import { Info, X } from "lucide-react"
import { useDemoMode } from "@/context/DemoModeContext"
import { Button } from "@/components/ui/button"

export function DemoBanner() {
  const { isDemoMode, disableDemoMode } = useDemoMode()

  if (!isDemoMode) return null

  return (
    <div className="border-b border-amber-200 bg-amber-50/80 px-4 py-2 text-xs text-amber-900">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Info className="size-3.5 shrink-0 text-amber-700" />
          <span>
            <strong>Demonstration Mode Active:</strong> Displaying sample dataset for interface preview. These figures do not represent live backend measurements.
          </span>
        </div>
        <Button
          size="xs"
          variant="outline"
          data-compact="true"
          onClick={disableDemoMode}
          className="h-7 shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
        >
          <X className="size-3" />
          Exit Demo Mode
        </Button>
      </div>
    </div>
  )
}
