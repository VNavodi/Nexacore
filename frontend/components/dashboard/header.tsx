"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { Bell, LogOut, Menu, Moon, Settings, Sun, User } from "lucide-react"
import { HeaderSearch } from "@/components/dashboard/header-search"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ProductAPI, ProductResponse } from "@/lib/api/productAPI"
import { useAppState } from "@/lib/app-state"
import { clearAuthSession } from "@/lib/auth-fetch"
import { getInitials } from "@/lib/format"

const MAX_LOW_STOCK_SHOWN = 8

const iconButton = "h-9 w-9 text-muted-foreground hover:text-foreground"

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const router = useRouter()
  const { profile, settings } = useAppState()

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card px-4 sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" className={`${iconButton} -ml-2 lg:hidden`} aria-label="Open menu" onClick={onOpenMenu}>
        <Menu className="h-5 w-5" />
      </Button>

      <div className="min-w-0 max-w-lg flex-1">
        <HeaderSearch />
      </div>

      <div className="ml-auto flex items-center gap-1">
        <p className="mr-3 hidden max-w-56 truncate text-sm font-medium md:block">{settings?.companyName}</p>
        <ThemeToggle />
        <LowStockBell />
        {profile?.role === "ADMIN" && (
          <Button asChild variant="ghost" size="icon" className={`${iconButton} hidden sm:inline-flex`}>
            <Link href="/settings" aria-label="Settings"><Settings className="h-5 w-5" /></Link>
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="ml-2 h-9 w-9 rounded-full p-0" aria-label="My account">
              <Avatar className="h-9 w-9">
                <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{getInitials(profile?.fullName ?? "")}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{profile?.fullName ?? "My Account"}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer" onClick={() => router.push("/profile")}>
              <User className="h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              className="cursor-pointer"
              onClick={() => {
                clearAuthSession()
                router.push("/login")
              }}
            >
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <Button
      variant="ghost"
      size="icon"
      className={iconButton}
      aria-label="Switch between light and dark"
      title="Switch between light and dark"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Moon className="h-5 w-5 dark:hidden" />
      <Sun className="hidden h-5 w-5 dark:block" />
    </Button>
  )
}

function LowStockBell() {
  const [items, setItems] = useState<ProductResponse[]>([])

  const load = () => {
    // The bell is only a hint, so a failure is not worth a message on every screen.
    void ProductAPI.getLowStockProducts().then(setItems).catch(() => {})
  }

  useEffect(load, [])

  return (
    <DropdownMenu onOpenChange={(open) => open && load()}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`relative ${iconButton}`}
          aria-label={`Low stock: ${items.length} items`}
        >
          <Bell className="h-5 w-5" />
          {items.length > 0 && (
            <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {items.length > 99 ? "99+" : items.length}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Low stock</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {items.length === 0 && <p className="px-2 py-3 text-sm text-muted-foreground">Nothing to reorder.</p>}
        {items.slice(0, MAX_LOW_STOCK_SHOWN).map((item) => (
          <DropdownMenuItem key={item.id} asChild>
            <Link href={`/items?q=${encodeURIComponent(item.sku)}`} className="flex cursor-pointer justify-between gap-3">
              <span className="truncate">{item.name}</span>
              <span className="shrink-0 text-muted-foreground">{item.stockOnHand} left</span>
            </Link>
          </DropdownMenuItem>
        ))}
        {items.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/reports?tab=low-stock" className="cursor-pointer">See the low stock report</Link>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
