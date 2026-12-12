import { cn } from "@/lib/utils"
import logoImg from "../../../ColabTrace-logo-final.png"

export function Logo({ className, size = "default" }) {
  const heightClass =
    size === "sm"
      ? "h-6"
      : size === "lg"
        ? "h-9 sm:h-10"
        : "h-7 sm:h-8"

  return (
    <div className={cn("inline-flex items-center select-none", className)}>
      <img
        src={logoImg}
        alt="ColabTrace"
        className={cn("w-auto max-w-full object-contain", heightClass)}
      />
    </div>
  )
}
