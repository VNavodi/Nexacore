"use client"

import { useState } from "react"
import { ChevronsUpDown, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CustomerDialog } from "@/components/dashboard/customer-dialog"
import { Customer } from "@/lib/api/customerAPI"

/** id is null for a one-time customer, whose name is only written on the invoice. */
export interface ChosenCustomer {
  id: number | null
  name: string
}

interface CustomerPickerProps {
  customers: Customer[]
  value: ChosenCustomer | null
  onChange: (customer: ChosenCustomer) => void
  onCustomerAdded: (customer: Customer) => void
}

export function CustomerPicker({ customers, value, onChange, onCustomerAdded }: CustomerPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState("")
  const [newCustomerName, setNewCustomerName] = useState<string | null>(null)
  const typed = text.trim()

  const choose = (customer: ChosenCustomer) => {
    onChange(customer)
    setText("")
    setIsOpen(false)
  }

  return (
    <>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" aria-label="Customer" aria-expanded={isOpen} className="w-full justify-between font-normal">
            <span className={`truncate ${value ? "" : "text-muted-foreground"}`}>
              {value ? value.name : "Choose a customer"}
              {value && value.id === null && <span className="text-muted-foreground"> (one-time)</span>}
            </span>
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <Command>
            <CommandInput placeholder="Name or phone number..." value={text} onValueChange={setText} />
            <CommandList>
              <CommandEmpty>Type a name to add a customer.</CommandEmpty>
              {customers.length > 0 && (
                <CommandGroup heading="Customers">
                  {customers.map((customer) => (
                    <CommandItem
                      key={customer.id}
                      value={`${customer.name} ${customer.phone ?? ""} #${customer.id}`}
                      onSelect={() => choose({ id: customer.id, name: customer.name })}
                    >
                      <span className="truncate">{customer.name}</span>
                      <span className="ml-auto text-xs text-muted-foreground">{customer.phone}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {typed && (
                <CommandGroup heading="Not in the list?" forceMount>
                  <CommandItem forceMount value={`save-new ${typed}`} onSelect={() => { setIsOpen(false); setNewCustomerName(typed) }}>
                    <UserPlus className="h-4 w-4" />
                    Save &quot;{typed}&quot; as a new customer
                  </CommandItem>
                  <CommandItem forceMount value={`one-time ${typed}`} onSelect={() => choose({ id: null, name: typed })}>
                    Use &quot;{typed}&quot; for this invoice only
                  </CommandItem>
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {newCustomerName !== null && (
        <CustomerDialog
          initial={{ name: newCustomerName }}
          onClose={() => setNewCustomerName(null)}
          onSaved={(customer) => {
            setNewCustomerName(null)
            onCustomerAdded(customer)
            choose({ id: customer.id, name: customer.name })
          }}
        />
      )}
    </>
  )
}
