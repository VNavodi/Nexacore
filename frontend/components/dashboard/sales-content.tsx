"use client"

import { useState, useEffect } from "react"
import { Plus, Printer, Trash2, Eye, TrendingDown } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field"
import { toast } from "sonner"
import { ChosenCustomer, CustomerPicker } from "@/components/dashboard/customer-picker"
import { useUrlSearch } from "@/hooks/use-url-search"
import { Customer, CustomerAPI } from "@/lib/api/customerAPI"
import { getDiscountAmount, Invoice, InvoiceAPI } from "@/lib/api/invoiceAPI"
import { ProductAPI } from "@/lib/api/productAPI"
import { useCanManage, useMoney, useTax } from "@/lib/app-state"
import { formatDate, toISODate } from "@/lib/format"

interface InvoiceLine {
  id: string
  skuNumber: string
  itemName: string
  qty: number
  unitPrice: number
  discount: number
  lineTotal: number
  /** Known once the SKU has been looked up. */
  stockOnHand: number | null
}

export function SalesContent() {
  const [invoiceItems, setInvoiceItems] = useState<InvoiceLine[]>([])
  const [invoiceRecords, setInvoiceRecords] = useState<Invoice[]>([])
  const [isLoadingInvoices, setIsLoadingInvoices] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null)

  const [filterStartDate, setFilterStartDate] = useState("")
  const [filterEndDate, setFilterEndDate] = useState("")
  const [appliedStartDate, setAppliedStartDate] = useState("")
  const [appliedEndDate, setAppliedEndDate] = useState("")

  const [customer, setCustomer] = useState<ChosenCustomer | null>(null)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useUrlSearch()
  const canManage = useCanManage()
  const money = useMoney()
  const taxRule = useTax("SALES")
  const [invoiceDate, setInvoiceDate] = useState(() => toISODate(new Date()))

  const loadInvoices = async () => {
    setIsLoadingInvoices(true)
    try {
      const data = await InvoiceAPI.getInvoices()
      setInvoiceRecords(data)
    } catch {
      toast.error("Failed to load invoice list")
    } finally {
      setIsLoadingInvoices(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void InvoiceAPI.getInvoices()
        .then((data) => setInvoiceRecords(data))
        .catch(() => toast.error("Failed to load invoice list"))
        .finally(() => setIsLoadingInvoices(false))
      void CustomerAPI.getCustomers()
        .then(setCustomers)
        .catch((error: Error) => toast.error(error.message))
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  const addInvoiceItem = () => {
    setInvoiceItems([
      ...invoiceItems,
      { id: Date.now().toString(), skuNumber: "", itemName: "", qty: 0, unitPrice: 0, discount: 0, lineTotal: 0, stockOnHand: null },
    ])
  }

  const removeInvoiceItem = (id: string) => {
    setInvoiceItems(invoiceItems.filter((item) => item.id !== id))
  }

  const updateInvoiceItem = (id: string, field: keyof InvoiceLine, value: string | number) => {
    setInvoiceItems(
      invoiceItems.map((item) => {
        if (item.id !== id) return item
        const updated = { ...item, [field]: value }
        if (field === "skuNumber") {
          updated.itemName = ""
          updated.unitPrice = 0
          updated.stockOnHand = null
        }
        const sub = updated.qty * updated.unitPrice
        updated.lineTotal = sub - sub * (updated.discount / 100)
        return updated
      })
    )
  }

  const handleSkuBlur = async (id: string, sku: string) => {
    if (!sku.trim()) return

    try {
      const productData = await ProductAPI.getProductBySku(sku.trim())
      if (!productData.active) throw new Error(`${productData.name} is deactivated and cannot be sold`)
      setInvoiceItems(prev => prev.map(item => {
        // Ignore the answer if the SKU was changed in the meantime.
        if (item.id !== id || item.skuNumber !== sku) return item
        const updated = {
          ...item,
          itemName: productData.name,
          unitPrice: productData.sellingPrice,
          stockOnHand: productData.stockOnHand,
        }
        const sub = updated.qty * updated.unitPrice
        updated.lineTotal = sub - sub * (updated.discount / 100)
        return updated
      }))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Product not found")
    }
  }

  const parseNum = (v: string) => (v.trim() === "" ? 0 : Number.isFinite(Number(v)) ? Number(v) : 0)
  const parseInt2 = (v: string) => (v.trim() === "" ? 0 : Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : 0)

  const subtotalBeforeDiscount = invoiceItems.reduce((s, i) => s + i.qty * i.unitPrice, 0)
  const discountAmount = invoiceItems.reduce((s, i) => s + (i.qty * i.unitPrice * i.discount) / 100, 0)
  const tax = ((subtotalBeforeDiscount - discountAmount) * taxRule.rate) / 100
  const grandTotal = subtotalBeforeDiscount - discountAmount + tax

  const handleConfirmSale = async () => {
    if (!customer) { toast.error("Please choose a customer"); return }
    if (invoiceItems.length === 0) { toast.error("Please add at least one item."); return }
    if (invoiceItems.some((i) => !i.itemName.trim() || i.qty <= 0 || i.unitPrice <= 0)) {
      toast.error("Each line needs a valid SKU and a quantity.")
      return
    }

    setIsSaving(true)
    try {
      const saved = await InvoiceAPI.createInvoice({
        customerId: customer.id,
        customerName: customer.name,
        invoiceDate,
        items: invoiceItems.map(({ skuNumber, qty, discount }) => ({ skuNumber, qty, discount })),
      })
      toast.success("Sale confirmed!", { description: `Invoice ${saved.invoiceNumber} saved and stock updated.`,
        action: { label: "Print", onClick: () => window.open(`/print/invoice/${saved.id}`, "_blank") },
      })
      setCustomer(null)
      setInvoiceItems([])
      await loadInvoices()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save invoice.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancelInvoice = async (invoice: Invoice) => {
    if (!window.confirm(`Cancel invoice ${invoice.invoiceNumber}? Its items go back into stock. This cannot be undone.`)) return
    try {
      await InvoiceAPI.cancelInvoice(invoice.id)
      toast.success(`Invoice ${invoice.invoiceNumber} cancelled`)
      await loadInvoices()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to cancel invoice.")
    }
  }

  const handleCancel = () => {
    setCustomer(null)
    setInvoiceItems([])
  }

  const handleApplyFilters = () => {
    setAppliedStartDate(filterStartDate)
    setAppliedEndDate(filterEndDate)
  }

  const filteredInvoices = invoiceRecords.filter(invoice => {
    const query = search.trim().toLowerCase()
    if (!invoice.invoiceNumber.toLowerCase().includes(query) && !invoice.customerName.toLowerCase().includes(query)) return false
    if (appliedStartDate && invoice.invoiceDate < appliedStartDate) return false
    if (appliedEndDate && invoice.invoiceDate > appliedEndDate) return false
    return true
  })

  return (
    <div className="space-y-6">
      {/* New Invoice */}
      <Card>
        <CardHeader>
          <CardTitle>New Invoice</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel>Customer</FieldLabel>
                <CustomerPicker
                  customers={customers}
                  value={customer}
                  onChange={setCustomer}
                  onCustomerAdded={(added) => setCustomers((current) => [...current, added])}
                />
              </Field>
            </FieldGroup>
            <FieldGroup>
              <Field>
                <FieldLabel>Invoice #</FieldLabel>
                <Input value="Assigned when saved" disabled className="bg-muted" />
              </Field>
            </FieldGroup>
            <FieldGroup>
              <Field>
                <FieldLabel>Date</FieldLabel>
                <Input type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
              </Field>
            </FieldGroup>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[150px]">SKU</TableHead>
                  <TableHead className="w-[200px]">Item</TableHead>
                  <TableHead className="w-[80px]">Qty</TableHead>
                  <TableHead className="w-[120px]">Unit Price</TableHead>
                  <TableHead className="w-[100px]">Discount %</TableHead>
                  <TableHead className="w-[120px] text-right">Line Total</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoiceItems.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Input
                        value={item.skuNumber}
                        onChange={(e) => updateInvoiceItem(item.id, "skuNumber", e.target.value)}
                        onBlur={() => handleSkuBlur(item.id, item.skuNumber)}
                        placeholder="SKU"
                      />
                    </TableCell>
                    <TableCell>
                      <Input value={item.itemName} readOnly tabIndex={-1} className="bg-muted" placeholder="Filled in from SKU" />
                      {item.stockOnHand !== null && (
                        <p className={`mt-1 text-xs ${item.qty > item.stockOnHand ? "text-red-600" : "text-muted-foreground"}`}>
                          {item.stockOnHand} in stock
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Input type="number" placeholder="Qty" value={item.qty === 0 ? "" : item.qty} onChange={(e) => updateInvoiceItem(item.id, "qty", parseInt2(e.target.value))} min={1} step={1} />
                    </TableCell>
                    <TableCell>
                      <Input value={item.unitPrice === 0 ? "" : item.unitPrice} readOnly tabIndex={-1} className="bg-muted" placeholder="Unit price" />
                    </TableCell>
                    <TableCell>
                      <Input type="number" placeholder="Discount %" value={item.discount === 0 ? "" : item.discount} onChange={(e) => updateInvoiceItem(item.id, "discount", parseNum(e.target.value))} min={0} max={100} />
                    </TableCell>
                    <TableCell className="text-right font-medium">{money(item.lineTotal)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => removeInvoiceItem(item.id)} className="h-8 w-8 text-muted-foreground hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <Button variant="outline" size="sm" onClick={addInvoiceItem}>
            <Plus className="mr-2 h-4 w-4" />
            Add Item
          </Button>

          <div className="flex justify-end">
            <div className="w-80 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal (Before Discount)</span>
                <span>{money(subtotalBeforeDiscount)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount Amount</span>
                <span>{money(-discountAmount)}</span>
              </div>
              {taxRule.rate > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{taxRule.label}</span>
                  <span>{money(tax)}</span>
                </div>
              )}
              <div className="border-t pt-3">
                <div className="flex justify-between">
                  <span className="text-xl font-bold">Grand Total</span>
                  <span className="text-xl font-bold">{money(grandTotal)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button variant="outline" onClick={handleCancel}>Cancel</Button>
            <Button onClick={handleConfirmSale} disabled={isSaving}>{isSaving ? "Saving..." : "Confirm Sale"}</Button>
          </div>
        </CardContent>
      </Card>



      {/* Customer Invoice List */}
      <Card>
        <CardContent className="p-4 flex items-center justify-end gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="mr-auto w-72"
          />
          <Input
            type="date"
            value={filterStartDate}
            onChange={(e) => setFilterStartDate(e.target.value)}
            className="w-40"
          />
          <span className="text-muted-foreground text-sm font-medium">to</span>
          <Input
            type="date"
            value={filterEndDate}
            onChange={(e) => setFilterEndDate(e.target.value)}
            className="w-40"
          />
          <Button onClick={handleApplyFilters} className="bg-zinc-900 hover:bg-zinc-800 text-white">
            Apply Filters
          </Button>
        </CardContent>

        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5" />
            Customer Invoice List
            <Badge variant="secondary" className="ml-auto">Ranked by Grand Total</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px] text-center">Rank</TableHead>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Customer Name</TableHead>
                  <TableHead>Invoice Date</TableHead>
                  <TableHead className="text-right">Grand Total</TableHead>
                  <TableHead className="text-right w-[220px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingInvoices ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Loading invoices...
                    </TableCell>
                  </TableRow>
                ) : filteredInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No invoices found matching criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredInvoices.map((invoice, index) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="text-center">
                        <Badge
                          variant={index === 0 ? "default" : index === 1 ? "secondary" : "outline"}
                          className="w-8 h-8 rounded-full flex items-center justify-center p-0 text-xs font-bold mx-auto"
                        >
                          #{index + 1}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-sm font-medium">
                        {invoice.invoiceNumber}
                        {invoice.status === "CANCELLED" && <Badge variant="destructive" className="ml-2">Cancelled</Badge>}
                      </TableCell>
                      <TableCell className="font-medium">{invoice.customerName}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(invoice.invoiceDate)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {money(invoice.grandTotal)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => setViewingInvoice(invoice)}>
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          View Order
                        </Button>
                        {canManage && invoice.status === "CONFIRMED" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="ml-1 text-destructive hover:text-destructive"
                            onClick={() => handleCancelInvoice(invoice)}
                          >
                            Cancel
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* View Order Dialog */}
      {viewingInvoice && (
        <Dialog open={!!viewingInvoice} onOpenChange={() => setViewingInvoice(null)}>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Invoice — {viewingInvoice.invoiceNumber}</DialogTitle>
              <DialogDescription>
                Customer: <span className="font-medium text-foreground">{viewingInvoice.customerName}</span>
                &nbsp;·&nbsp;
                Date: {formatDate(viewingInvoice.invoiceDate)}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-md border mt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-center">Disc %</TableHead>
                    <TableHead className="text-right">Line Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(viewingInvoice.items ?? []).map((item, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-mono text-xs">{item.skuNumber || "—"}</TableCell>
                      <TableCell className="font-medium">{item.itemName}</TableCell>
                      <TableCell className="text-center">{item.qty}</TableCell>
                      <TableCell className="text-right">{money(item.unitPrice)}</TableCell>
                      <TableCell className="text-center text-muted-foreground">{item.discount ?? 0}%</TableCell>
                      <TableCell className="text-right font-medium">{money(item.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex justify-end mt-2">
              <div className="w-64 space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{money(viewingInvoice.subtotal)}</span>
                </div>
                {getDiscountAmount(viewingInvoice) >= 0.005 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Discount</span>
                    <span>{money(-getDiscountAmount(viewingInvoice))}</span>
                  </div>
                )}
                {viewingInvoice.taxLabel && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>{viewingInvoice.taxLabel}</span>
                    <span>{money(viewingInvoice.tax)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold border-t pt-2">
                  <span>Grand Total</span>
                  <span>{money(viewingInvoice.grandTotal)}</span>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button asChild variant="outline">
                <a href={`/print/invoice/${viewingInvoice.id}`} target="_blank">
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </a>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
