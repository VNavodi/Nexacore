"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { PrintDocument } from "@/components/print/print-document"
import { PurchaseAPI, PurchaseOrder } from "@/lib/api/purchaseAPI"
import { VendorAPI, VendorResponse } from "@/lib/api/vendorAPI"
import { useMoney } from "@/lib/app-state"
import { formatDate } from "@/lib/format"

export default function PrintPurchaseOrderPage() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<{ order: PurchaseOrder; vendor?: VendorResponse } | null>(null)
  const [error, setError] = useState("")
  const money = useMoney()

  useEffect(() => {
    Promise.all([PurchaseAPI.getPurchaseOrder(id), VendorAPI.getAllVendors()])
      .then(([order, vendors]) => setData({ order, vendor: vendors.find((v) => v.id === order.vendorId) }))
      .catch((err: Error) => setError(err.message))
  }, [id])

  if (!data) return <p className="p-8">{error || "Loading..."}</p>

  const { order, vendor } = data

  // Internal notes are left out on purpose: this page goes to the supplier.
  return (
    <PrintDocument
      title="Purchase Order"
      number={order.poNumber}
      stamp={order.status === "draft" ? "DRAFT" : undefined}
      party={{ label: "Supplier", lines: [order.supplier, vendor?.phone, vendor?.email] }}
      details={[
        ["Order date", formatDate(order.orderDate)],
        ["Expected delivery", order.expectedDeliveryDate && formatDate(order.expectedDeliveryDate)],
        ["Payment terms", order.paymentTerms],
      ]}
      columns={["Item", "Qty", "Unit cost", "Total"]}
      rows={order.items.map((line) => [line.itemName, String(line.orderedQty), money(line.unitCost), money(line.lineTotal)])}
      totals={[
        ["Subtotal", order.subtotal],
        ...(order.taxLabel ? [[order.taxLabel, order.tax] as [string, number]] : []),
        ["Total", order.grandTotal],
      ]}
      notes={[
        ["Deliver to", order.deliveryAddress],
        ["Instructions", order.supplierInstructions],
        ["Terms and conditions", order.termsAndConditions],
      ]}
    />
  )
}
