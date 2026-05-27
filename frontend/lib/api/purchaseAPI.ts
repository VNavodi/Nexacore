import { apiRequest } from "@/lib/api/client"

export interface PurchaseOrderLine {
  id: number
  productId: number | null
  itemName: string
  orderedQty: number
  unitCost: number
  expectedDate: string | null
  receivedQty: number
  lineTotal: number
}

export interface PurchaseOrder {
  id: number
  poNumber: string
  vendorId: number | null
  supplier: string
  orderDate: string
  expectedDeliveryDate: string | null
  deliveryAddress: string
  paymentTerms: string
  internalNotes: string
  supplierInstructions: string
  termsAndConditions: string
  status: string
  totalItems: number
  subtotal: number
  tax: number
  /** Percentage. Fixed once the order is no longer a draft. */
  taxRate: number
  taxLabel: string | null
  grandTotal: number
  items: PurchaseOrderLine[]
}

export const PurchaseAPI = {
  getPurchaseOrder: (id: string) =>
    apiRequest<PurchaseOrder>(`/purchase-orders/${id}`, { errorMessage: "Failed to load the purchase order" }),
}
