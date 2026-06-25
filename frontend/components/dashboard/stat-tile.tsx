import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatTileProps {
  label: string
  value: string
  detail?: React.ReactNode
  href?: string
  icon?: LucideIcon
  className?: string
}

export function StatTile({ label, value, detail, href, icon: Icon, className }: StatTileProps) {
  const tile = (
    <Card className={cn("h-full gap-0 p-5", href && "transition-colors group-hover:border-brand/50", !href && className)}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {Icon && <Icon className="h-4.5 w-4.5 shrink-0 text-brand" strokeWidth={1.75} />}
      </div>
      <p className="mt-2 break-words text-2xl font-semibold tracking-tight">{value}</p>
      {detail && <p className="mt-1 text-sm text-muted-foreground">{detail}</p>}
    </Card>
  )
  return href ? (
    <Link href={href} className={cn("group rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring", className)}>{tile}</Link>
  ) : (
    tile
  )
}
