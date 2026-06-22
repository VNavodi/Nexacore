import Image from "next/image"
import { cn } from "@/lib/utils"

/** The silver letters need a dark background. */
export function BrandLogo({ markOnly = false, className }: { markOnly?: boolean; className?: string }) {
  return (
    <span className={cn("flex h-9 items-center gap-2.5", className)}>
      <Image src="/logo-mark.png" alt={markOnly ? "Nexacore" : ""} width={186} height={218} className="h-full w-auto brightness-125" priority />
      {!markOnly && <Image src="/logo-wordmark.png" alt="Nexacore" width={602} height={82} className="h-1/2 w-auto" priority />}
    </span>
  )
}
