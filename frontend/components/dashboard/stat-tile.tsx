import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"

interface StatTileProps {
  label: string
  value: string
  detail?: React.ReactNode
  href?: string
}

export function StatTile({ label, value, detail, href }: StatTileProps) {
  const tile = (
    <Card className={href ? "h-full transition-colors hover:border-foreground/30" : "h-full"}>
      <CardContent className="p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold">{value}</p>
        {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
      </CardContent>
    </Card>
  )
  return href ? <Link href={href}>{tile}</Link> : tile
}
