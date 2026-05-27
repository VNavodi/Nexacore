"use client"

import { useEffect, useMemo, useState } from "react"
import { Pencil, Plus, Search, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { CustomerDialog } from "@/components/dashboard/customer-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useUrlSearch } from "@/hooks/use-url-search"
import { Customer, CustomerAPI, CustomerWithSales } from "@/lib/api/customerAPI"
import { useCanManage, useMoney } from "@/lib/app-state"
import { formatDate } from "@/lib/format"

export function CustomersContent() {
  const [customers, setCustomers] = useState<CustomerWithSales[] | null>(null)
  const [search, setSearch] = useUrlSearch()
  const [editing, setEditing] = useState<Customer | { name: string } | null>(null)
  const canManage = useCanManage()
  const money = useMoney()

  const load = () =>
    CustomerAPI.getCustomers()
      .then(setCustomers)
      .catch((error: Error) => {
        toast.error(error.message)
        setCustomers((current) => current ?? [])
      })

  useEffect(() => {
    void load()
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return (customers ?? []).filter((customer) =>
      [customer.name, customer.phone, customer.email].some((value) => value?.toLowerCase().includes(query))
    )
  }, [customers, search])

  const handleDelete = async (customer: Customer) => {
    if (!window.confirm(`Are you sure you want to delete "${customer.name}"?`)) return
    try {
      await CustomerAPI.deleteCustomer(customer.id)
      toast.success("Customer deleted")
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete customer")
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-foreground">Customers</h1>

      <Card>
        <CardContent className="flex items-center justify-between gap-4 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search customers..."
              className="w-[320px] pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Button onClick={() => setEditing({ name: "" })}>
            <Plus className="mr-2 h-4 w-4" />
            New Customer
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Address</TableHead>
                <TableHead className="text-right">Invoices</TableHead>
                <TableHead className="text-right">Total Sales</TableHead>
                <TableHead>Last Sale</TableHead>
                {canManage && <TableHead className="w-[100px] text-right">Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    {customers === null ? "Loading customers..." : "No customers found"}
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                    <TableCell>{customer.phone ?? "-"}</TableCell>
                    <TableCell>{customer.email ?? "-"}</TableCell>
                    <TableCell className="max-w-[240px] truncate">{customer.address ?? "-"}</TableCell>
                    <TableCell className="text-right tabular-nums">{customer.invoiceCount}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(customer.totalSales)}</TableCell>
                    <TableCell>{customer.lastInvoiceDate ? formatDate(customer.lastInvoiceDate) : "-"}</TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Edit" onClick={() => setEditing(customer)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          title="Delete"
                          onClick={() => handleDelete(customer)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {editing && (
        <CustomerDialog
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            void load()
          }}
        />
      )}
    </div>
  )
}
