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

export interface EmailStatus {
  /** False until the SMTP values are set on the server. */
  configured: boolean
  from: string | null
  /** Null when the last email was sent. */
  lastError: string | null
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

  getEmailStatus: () => apiRequest<EmailStatus>("/settings/email", { errorMessage: "Failed to load the email status" }),

  /** Goes to the saved notification address. */
  sendTestEmail: () =>
    apiRequest<void>("/settings/email/test", { method: "POST", errorMessage: "Failed to send the test email" }),

  getTaxRules: () => apiRequest<TaxRule[]>("/settings/tax-rules", { errorMessage: "Failed to load tax rules" }),

  createTaxRule: (data: TaxRuleRequest) =>
    apiRequest<TaxRule>("/settings/tax-rules", { method: "POST", body: data, errorMessage: "Failed to save tax rule" }),

  updateTaxRule: (id: number, data: TaxRuleRequest) =>
    apiRequest<TaxRule>(`/settings/tax-rules/${id}`, { method: "PUT", body: data, errorMessage: "Failed to save tax rule" }),

  deleteTaxRule: (id: number) =>
    apiRequest<void>(`/settings/tax-rules/${id}`, { method: "DELETE", errorMessage: "Failed to delete tax rule" }),
}
