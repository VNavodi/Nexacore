"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { ReportAPI, SearchResult } from "@/lib/api/reportAPI"

const screens: Record<SearchResult["type"], { label: string; path: string }> = {
  item: { label: "Item", path: "/items" },
  invoice: { label: "Invoice", path: "/sales-orders" },
  "purchase-order": { label: "Purchase order", path: "/purchase-orders" },
  customer: { label: "Customer", path: "/customers" },
  vendor: { label: "Vendor", path: "/vendors" },
}

export function HeaderSearch() {
  const router = useRouter()
  const [text, setText] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const [found, setFound] = useState<{ query: string; results: SearchResult[] } | null>(null)
  const query = text.trim()
  const results = found?.query === query ? found.results : null

  useEffect(() => {
    if (query.length < 2) return
    let isCurrent = true
    const timer = setTimeout(() => {
      ReportAPI.search(query)
        .then((list) => isCurrent && setFound({ query, results: list }))
        .catch(() => isCurrent && setFound({ query, results: [] }))
    }, 250)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [query])

  const open = (result: SearchResult) => {
    setIsOpen(false)
    setText("")
    router.push(`${screens[result.type].path}?q=${encodeURIComponent(result.term)}`)
  }

  return (
    <form
      className="relative"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        if (results?.length) open(results[0])
      }}
      onFocus={() => setIsOpen(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setIsOpen(false)}
      onKeyDown={(event) => event.key === "Escape" && setIsOpen(false)}
    >
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
      <Input
        type="search"
        aria-label="Search everything"
        placeholder="Search items, invoices, orders, customers..."
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setIsOpen(true)
        }}
        className="h-9 w-full rounded-full border-gray-300 bg-gray-50 pl-10 pr-4 text-sm text-gray-900 placeholder:text-gray-400"
      />
      {isOpen && query.length >= 2 && (
        <div className="absolute left-0 right-0 top-11 max-h-96 overflow-y-auto rounded-lg border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
          {results === null && <p className="px-3 py-2 text-muted-foreground">Searching...</p>}
          {results?.length === 0 && <p className="px-3 py-2 text-muted-foreground">Nothing found</p>}
          {results?.map((result) => (
            <button
              key={`${result.type}-${result.id}`}
              type="button"
              className="flex w-full items-center gap-3 rounded px-3 py-2 text-left hover:bg-accent focus:bg-accent focus:outline-none"
              onClick={() => open(result)}
            >
              <span className="min-w-0 flex-1 truncate">
                <span className="font-medium">{result.title}</span>
                {result.subtitle && <span className="ml-2 text-muted-foreground">{result.subtitle}</span>}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">{screens[result.type].label}</span>
            </button>
          ))}
        </div>
      )}
    </form>
  )
}
