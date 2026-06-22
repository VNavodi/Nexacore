"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { MobileSidebar, Sidebar } from "./sidebar"
import { Header } from "./header"
import { toast } from "sonner"
import { refreshAppState } from "@/lib/app-state"
import { cn } from "@/lib/utils"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const hasSession = Boolean(localStorage.getItem("token"))
    if (!hasSession) {
      router.replace("/login")
      return
    }
    refreshAppState().catch((error: Error) => toast.error(error.message))
  }, [router])

  return (
    <div className="min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onCollapsedChange={setCollapsed} />
      <MobileSidebar open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} />
      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-200", collapsed ? "lg:pl-17" : "lg:pl-60")}>
        <Header onOpenMenu={() => setMobileMenuOpen(true)} />
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-6 lg:p-8">
          {/* Some screens read the address, which Next.js only allows inside Suspense. */}
          <Suspense>{children}</Suspense>
        </main>
      </div>
    </div>
  )
}
