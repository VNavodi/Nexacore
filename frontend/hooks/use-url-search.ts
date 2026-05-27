"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"

/** Search box state that starts with ?q= from the address, which the header search uses. */
export function useUrlSearch() {
  const fromUrl = useSearchParams().get("q") ?? ""
  const [lastFromUrl, setLastFromUrl] = useState(fromUrl)
  const [search, setSearch] = useState(fromUrl)

  if (fromUrl !== lastFromUrl) {
    setLastFromUrl(fromUrl)
    setSearch(fromUrl)
  }

  return [search, setSearch] as const
}
