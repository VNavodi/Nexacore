import { apiRequest } from "@/lib/api/client"

export interface AppSettings {
  companyName: string
  phone: string | null
  address: string | null
  /** ISO code such as LKR. Only changes how amounts are shown. */
  defaultCurrency: string
  notificationEmail: string
  /** Used for items without their own reorder level. */
  lowStockThreshold: number
  lowStockAlertsEnabled: boolean
}

export type TaxAppliesTo = "SALES" | "PURCHASES" | "BOTH"

export interface TaxRuleRequest {
  name: string
  rate: number
  appliesTo: TaxAppliesTo
  active: boolean
}

export interface TaxRule extends TaxRuleRequest {
  id: number
}

export const SettingsAPI = {
  getSettings: () => apiRequest<AppSettings>("/settings", { errorMessage: "Failed to load settings" }),

  updateSettings: (data: AppSettings) =>
    apiRequest<AppSettings>("/settings", { method: "PUT", body: data, errorMessage: "Failed to save settings" }),

  getTaxRules: () => apiRequest<TaxRule[]>("/settings/tax-rules", { errorMessage: "Failed to load tax rules" }),

  createTaxRule: (data: TaxRuleRequest) =>
    apiRequest<TaxRule>("/settings/tax-rules", { method: "POST", body: data, errorMessage: "Failed to save tax rule" }),

  updateTaxRule: (id: number, data: TaxRuleRequest) =>
    apiRequest<TaxRule>(`/settings/tax-rules/${id}`, { method: "PUT", body: data, errorMessage: "Failed to save tax rule" }),

  deleteTaxRule: (id: number) =>
    apiRequest<void>(`/settings/tax-rules/${id}`, { method: "DELETE", errorMessage: "Failed to delete tax rule" }),
}
