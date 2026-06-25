"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BarChart3,
  Building2,
  Home,
  Link2,
  type LucideIcon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingCart,
  Truck,
  Users,
} from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { useAppState } from "@/lib/app-state"
import { cn } from "@/lib/utils"

interface NavItem {
  name: string
  href: string
  icon: LucideIcon
  adminOnly?: boolean
}

const navGroups: NavItem[][] = [
  [
    { name: "Home", href: "/dashboard", icon: Home },
    { name: "Inventory", href: "/items", icon: Package },
    { name: "Sales", href: "/sales-orders", icon: ShoppingCart },
    { name: "Purchases", href: "/purchase-orders", icon: Truck },
  ],
  [
    { name: "Customers", href: "/customers", icon: Users },
    { name: "Vendors", href: "/vendors", icon: Building2 },
  ],
  [
    { name: "Reports", href: "/reports", icon: BarChart3 },
    { name: "Integrations", href: "/integrations", icon: Link2 },
    { name: "Settings", href: "/settings", icon: Settings, adminOnly: true },
  ],
]

function Navigation({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname()
  const { profile, integrationStatus } = useAppState()
  const isAdmin = profile?.role === "ADMIN"
  const needsAttention = integrationStatus?.needsAttention ?? 0

  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
      {navGroups.map((group, index) => (
        <ul key={index} className={cn("space-y-1", index > 0 && "mt-4 border-t border-sidebar-border pt-4")}>
          {group.filter((item) => !item.adminOnly || isAdmin).map(({ name, href, icon: Icon }) => {
            const isActive = pathname === href
            const showCount = href === "/integrations" && needsAttention > 0
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  title={collapsed ? name : undefined}
                  aria-label={collapsed ? name : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                  {!collapsed && <span>{name}</span>}
                  {showCount && (
                    <span
                      className={cn(
                        "rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-black",
                        collapsed ? "absolute right-0.5 top-0.5" : "ml-auto"
                      )}
                      title={`${needsAttention} orders need attention`}
                    >
                      {needsAttention}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      ))}
    </nav>
  )
}

interface SidebarProps {
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
}

export function Sidebar({ collapsed, onCollapsedChange }: SidebarProps) {
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex",
        collapsed ? "w-17" : "w-60"
      )}
    >
      <Link href="/dashboard" className="flex h-16 shrink-0 items-center px-4.5" aria-label="Nexacore home">
        <BrandLogo markOnly={collapsed} />
      </Link>
      <Navigation collapsed={collapsed} />
      <div className="border-t border-sidebar-border p-3">
        <button
          type="button"
          onClick={() => onCollapsedChange(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <ToggleIcon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
          {!collapsed && "Collapse"}
        </button>
      </div>
    </aside>
  )
}

/** The same menu as a drawer, for phones and tablets. */
export function MobileSidebar({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-72 gap-0 border-sidebar-border bg-sidebar text-white" aria-describedby={undefined}>
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <div className="flex h-16 shrink-0 items-center px-5"><BrandLogo /></div>
        <Navigation onNavigate={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  )
}
