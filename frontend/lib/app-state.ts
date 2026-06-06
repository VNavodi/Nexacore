"use client"

import { useSyncExternalStore } from "react"
import { AUTH_SESSION_EXPIRED_EVENT } from "@/lib/auth-fetch"
import { IntegrationAPI, IntegrationStatus } from "@/lib/api/integrationAPI"
import { AppSettings, SettingsAPI, TaxAppliesTo, TaxRule } from "@/lib/api/settingsAPI"
import { ProfileAPI, UserProfile } from "@/lib/api/userAPI"
import { formatMoney } from "@/lib/format"

/** Data that most screens need. It is null until the server has answered. */
interface AppState {
  profile: UserProfile | null
  settings: AppSettings | null
  taxRules: TaxRule[]
  integrationStatus: IntegrationStatus | null
}

const emptyState: AppState = { profile: null, settings: null, taxRules: [], integrationStatus: null }
let state = emptyState
const listeners = new Set<() => void>()

export function setAppState(changes: Partial<AppState>) {
  state = { ...state, ...changes }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

if (typeof window !== "undefined") {
  // The next person to log in must not see this one's data.
  window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, () => setAppState(emptyState))
}

export async function refreshAppState() {
  const [profile, settings, taxRules, integrationStatus] = await Promise.all([
    ProfileAPI.get(),
    SettingsAPI.getSettings(),
    SettingsAPI.getTaxRules(),
    IntegrationAPI.getStatus(),
  ])
  setAppState({ profile, settings, taxRules, integrationStatus })
}

export function useAppState() {
  return useSyncExternalStore(subscribe, () => state, () => emptyState)
}

/** Formats an amount in the currency chosen in settings. */
export function useMoney() {
  const currency = useAppState().settings?.defaultCurrency ?? "LKR"
  return (amount: number) => formatMoney(amount, currency)
}

/** Staff can view and sell, but not change items, purchases, vendors or customers. */
export function useCanManage() {
  const role = useAppState().profile?.role
  return role === "ADMIN" || role === "MANAGER"
}

/** The active tax rules together. The server calculates the final tax in the same way. */
export function useTax(kind: Exclude<TaxAppliesTo, "BOTH">) {
  const rules = useAppState().taxRules.filter(
    (rule) => rule.active && (rule.appliesTo === kind || rule.appliesTo === "BOTH")
  )
  return {
    rate: rules.reduce((sum, rule) => sum + rule.rate, 0),
    label: rules.map((rule) => `${rule.name} ${rule.rate}%`).join(", "),
  }
}
