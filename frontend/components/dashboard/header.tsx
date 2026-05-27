"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Bell, LogOut, Settings, User } from "lucide-react"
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

export function Header() {
  const router = useRouter()
  const { profile, settings } = useAppState()

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4">
      <p className="w-48 truncate text-sm font-medium text-gray-700">{settings?.companyName}</p>

      <div className="max-w-lg flex-1">
        <HeaderSearch />
      </div>

      <div className="flex w-48 items-center justify-end gap-3">
        <LowStockBell />
        {profile?.role === "ADMIN" && (
          <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-gray-500 hover:text-gray-700">
            <Link href="/settings" aria-label="Settings"><Settings className="h-5 w-5" /></Link>
          </Button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full p-0" aria-label="My account">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-teal-600 text-xs text-white">{getInitials(profile?.fullName ?? "")}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>{profile?.fullName ?? "My Account"}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer" onClick={() => router.push("/profile")}>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem
              className="cursor-pointer text-red-600"
              onClick={() => {
                clearAuthSession()
                router.push("/login")
              }}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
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
          className="relative h-8 w-8 text-gray-500 hover:text-gray-700"
          aria-label={`Low stock: ${items.length} items`}
        >
          <Bell className="h-5 w-5" />
          {items.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">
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
