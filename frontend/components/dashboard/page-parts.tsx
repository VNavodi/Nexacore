import { type LucideIcon, Search } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  description?: string
  /** Buttons on the right. */
  children?: React.ReactNode
}

export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

/** A card whose table reaches the edges. Put a CardToolbar above the table. */
export function TableCard({ className, ...props }: React.ComponentProps<"div">) {
  return <Card className={cn("gap-0 overflow-hidden py-0", className)} {...props} />
}

interface CardToolbarProps {
  title?: string
  description?: string
  children?: React.ReactNode
}

export function CardToolbar({ title, description, children }: CardToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
      {title && (
        <div className="mr-auto min-w-0 py-1">
          <h2 className="font-semibold">{title}</h2>
          {description && <p className="mt-0.5 max-w-3xl text-sm text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </div>
  )
}

export function SearchInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input aria-label={props.placeholder} className="pl-9" {...props} />
    </div>
  )
}

interface EmptyRowProps {
  columns: number
  icon?: LucideIcon
  text: string
  hint?: string
}

export function EmptyRow({ columns, icon: Icon, text, hint }: EmptyRowProps) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columns} className="whitespace-normal py-12 text-center">
        {Icon && <Icon className="mx-auto mb-3 h-8 w-8 text-muted-foreground/60" strokeWidth={1.5} />}
        <p className={hint ? "font-medium" : "text-muted-foreground"}>{text}</p>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </TableCell>
    </TableRow>
  )
}
