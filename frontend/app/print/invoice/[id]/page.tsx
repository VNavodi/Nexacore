"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { PrintDocument } from "@/components/print/print-document"
import { Customer, CustomerAPI } from "@/lib/api/customerAPI"
import { getDiscountAmount, Invoice, InvoiceAPI } from "@/lib/api/invoiceAPI"
import { useMoney } from "@/lib/app-state"
import { formatDate } from "@/lib/format"

export default function PrintInvoicePage() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<{ invoice: Invoice; customer?: Customer } | null>(null)
  const [error, setError] = useState("")
  const money = useMoney()

  useEffect(() => {
    Promise.all([InvoiceAPI.getInvoice(id), CustomerAPI.getCustomers()])
      .then(([invoice, customers]) => setData({ invoice, customer: customers.find((c) => c.id === invoice.customerId) }))
      .catch((err: Error) => setError(err.message))
  }, [id])

  if (!data) return <p className="p-8">{error || "Loading..."}</p>

  const { invoice, customer } = data
  const discount = getDiscountAmount(invoice)
  const hasDiscount = discount >= 0.005

  return (
    <PrintDocument
      title="Invoice"
      number={invoice.invoiceNumber}
      stamp={invoice.status === "CANCELLED" ? "CANCELLED" : undefined}
      party={{ label: "Bill to", lines: [invoice.customerName, customer?.address, customer?.phone, customer?.email] }}
      details={[["Date", formatDate(invoice.invoiceDate)]]}
      columns={["Item", "Qty", "Unit price", ...(hasDiscount ? ["Discount"] : []), "Total"]}
      rows={invoice.items.map((item) => [
        item.skuNumber ? `${item.itemName} (${item.skuNumber})` : item.itemName,
        String(item.qty),
        money(item.unitPrice),
        ...(hasDiscount ? [`${item.discount ?? 0}%`] : []),
        money(item.lineTotal),
      ])}
      totals={[
        ["Subtotal", invoice.subtotal],
        ...(hasDiscount ? [["Discount", -discount] as [string, number]] : []),
        ...(invoice.taxLabel ? [[invoice.taxLabel, invoice.tax] as [string, number]] : []),
        ["Total", invoice.grandTotal],
      ]}
    />
  )
}
