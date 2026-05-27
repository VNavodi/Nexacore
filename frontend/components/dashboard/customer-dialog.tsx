"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Customer, CustomerAPI } from "@/lib/api/customerAPI"

interface CustomerDialogProps {
  /** The customer to edit, or only a name to start a new one. */
  initial: Customer | { name: string }
  onClose: () => void
  onSaved: (customer: Customer) => void
}

/** Render it only while it is open, so that the form starts with the initial values. */
export function CustomerDialog({ initial, onClose, onSaved }: CustomerDialogProps) {
  const existing = "id" in initial ? initial : null
  const [form, setForm] = useState({
    name: initial.name,
    phone: existing?.phone ?? "",
    email: existing?.email ?? "",
    address: existing?.address ?? "",
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.name.trim()) {
      toast.error("Customer name is required")
      return
    }
    setIsSaving(true)
    try {
      const saved = existing
        ? await CustomerAPI.updateCustomer(existing.id, form)
        : await CustomerAPI.createCustomer(form)
      toast.success(existing ? "Customer updated" : "Customer added")
      onSaved(saved)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save customer")
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[520px]" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{existing ? "Edit Customer" : "New Customer"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="customer-name">Name</Label>
            <Input id="customer-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="customer-phone">Phone</Label>
              <Input id="customer-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="customer-email">Email</Label>
              <Input id="customer-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="customer-address">Address</Label>
            <Textarea id="customer-address" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Customer
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
