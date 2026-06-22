"use client"

import { useEffect, useMemo, useState } from "react"
import { Pencil, Plus, Trash2, Users } from "lucide-react"
import { toast } from "sonner"
import { CustomerDialog } from "@/components/dashboard/customer-dialog"
import { CardToolbar, EmptyRow, PageHeader, SearchInput, TableCard } from "@/components/dashboard/page-parts"
import { Button } from "@/components/ui/button"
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
      <PageHeader title="Customers" description="Who you sell to, and what they have bought.">
        <Button onClick={() => setEditing({ name: "" })}>
          <Plus className="h-4 w-4" />
          New Customer
        </Button>
      </PageHeader>

      <TableCard>
        <CardToolbar>
          <SearchInput placeholder="Search customers..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </CardToolbar>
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
                <EmptyRow
                  columns={8}
                  icon={customers === null ? undefined : Users}
                  text={customers === null ? "Loading customers..." : "No customers found"}
                  hint={customers?.length === 0 ? "Add your first customer to use them on invoices." : undefined}
                />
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
      </TableCard>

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
