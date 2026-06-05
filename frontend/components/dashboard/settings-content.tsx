"use client"

import { useEffect, useState } from "react"
import { Building, KeyRound, Loader2, Mail, Pencil, Percent, Plus, Trash2, Users } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { AppSettings, EmailStatus, SettingsAPI, TaxAppliesTo, TaxRule, TaxRuleRequest } from "@/lib/api/settingsAPI"
import { Role, UserAccount, UserAPI } from "@/lib/api/userAPI"
import { refreshAppState, setAppState, useAppState } from "@/lib/app-state"

const currencies = {
  LKR: "Sri Lankan Rupee",
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "British Pound",
  INR: "Indian Rupee",
  AUD: "Australian Dollar",
}

const roles: Record<Role, string> = {
  ADMIN: "Admin - everything, including users and settings",
  MANAGER: "Manager - items, purchases, vendors, customers and sales",
  STAFF: "Staff - view records and make sales",
}

const roleNames: Record<Role, string> = { ADMIN: "Admin", MANAGER: "Manager", STAFF: "Staff" }

const taxScopes: Record<TaxAppliesTo, string> = {
  BOTH: "Sales and purchases",
  SALES: "Sales only",
  PURCHASES: "Purchases only",
}

const showError = (error: unknown) => toast.error(error instanceof Error ? error.message : "Something went wrong")

export function SettingsContent() {
  const { profile, settings } = useAppState()

  if (!profile || !settings) return <p className="text-muted-foreground">Loading settings...</p>
  if (profile.role !== "ADMIN") return <p className="text-muted-foreground">Only an admin can change the settings.</p>

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-foreground">Settings</h1>
      <Tabs defaultValue="company">
        <TabsList>
          <TabsTrigger value="company"><Building className="h-4 w-4" />Company</TabsTrigger>
          <TabsTrigger value="users"><Users className="h-4 w-4" />Users</TabsTrigger>
          <TabsTrigger value="tax"><Percent className="h-4 w-4" />Tax Rules</TabsTrigger>
          <TabsTrigger value="email"><Mail className="h-4 w-4" />Email Alerts</TabsTrigger>
        </TabsList>
        <TabsContent value="company" className="mt-4"><CompanyPanel settings={settings} /></TabsContent>
        <TabsContent value="users" className="mt-4"><UsersPanel ownUsername={profile.username} /></TabsContent>
        <TabsContent value="tax" className="mt-4"><TaxPanel /></TabsContent>
        <TabsContent value="email" className="mt-4"><EmailPanel settings={settings} /></TabsContent>
      </Tabs>
    </div>
  )
}

function CompanyPanel({ settings }: { settings: AppSettings }) {
  const [form, setForm] = useState({
    companyName: settings.companyName,
    phone: settings.phone ?? "",
    address: settings.address ?? "",
    defaultCurrency: settings.defaultCurrency,
    lowStockThreshold: String(settings.lowStockThreshold),
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const lowStockThreshold = Number(form.lowStockThreshold)
    if (form.lowStockThreshold.trim() === "" || !Number.isInteger(lowStockThreshold) || lowStockThreshold < 0) {
      toast.error("The low stock level must be a whole number, 0 or more")
      return
    }
    setIsSaving(true)
    try {
      setAppState({ settings: await SettingsAPI.updateSettings({ ...settings, ...form, lowStockThreshold }) })
      toast.success("Settings saved")
    } catch (error) {
      showError(error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Company</CardTitle>
        <CardDescription>The name, phone number and address are printed on invoices and purchase orders.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="company-name">Company Name</Label>
              <Input id="company-name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company-phone">Phone Number</Label>
              <Input id="company-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-address">Address</Label>
            <Textarea id="company-address" rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Select value={form.defaultCurrency} onValueChange={(defaultCurrency) => setForm({ ...form, defaultCurrency })}>
                <SelectTrigger id="currency" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(currencies).map(([code, name]) => (
                    <SelectItem key={code} value={code}>{code} - {name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Changes how amounts are shown. Saved amounts are not converted.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="low-stock">Low Stock Level</Label>
              <Input id="low-stock" type="number" min={0} step={1} value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })} />
              <p className="text-xs text-muted-foreground">Used for items that have no reorder level of their own.</p>
            </div>
          </div>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function EmailPanel({ settings }: { settings: AppSettings }) {
  const [status, setStatus] = useState<EmailStatus | null>(null)
  const [enabled, setEnabled] = useState(settings.lowStockAlertsEnabled)
  const [address, setAddress] = useState(settings.notificationEmail)
  const [busy, setBusy] = useState<"save" | "test" | null>(null)

  const loadStatus = () => SettingsAPI.getEmailStatus().then(setStatus).catch(showError)

  useEffect(() => {
    void loadStatus()
  }, [])

  const save = async () => {
    const saved = await SettingsAPI.updateSettings({ ...settings, lowStockAlertsEnabled: enabled, notificationEmail: address.trim() })
    setAppState({ settings: saved })
  }

  const run = async (kind: "save" | "test", action: () => Promise<void>) => {
    setBusy(kind)
    try {
      await action()
    } catch (error) {
      showError(error)
    }
    await loadStatus()
    setBusy(null)
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void run("save", async () => {
      await save()
      toast.success("Email alerts saved")
    })
  }

  const handleTest = () =>
    run("test", async () => {
      // Tests the address on the screen, not an older saved one.
      await save()
      await SettingsAPI.sendTestEmail()
      toast.success(`Test email sent to ${address.trim()}`)
    })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Email Alerts</CardTitle>
        <CardDescription>
          One email is sent when an item reaches its low stock level. It is sent again only if the item is restocked and runs low once more.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="max-w-xl space-y-6">
          {status && (
            <p className={status.configured && !status.lastError ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>
              {!status.configured
                ? "Email is not set up. Set the SMTP values in the .env file and restart the server."
                : status.lastError ?? `Emails are sent from ${status.from}.`}
            </p>
          )}
          <div className="flex items-center gap-2">
            <Switch id="alerts-enabled" checked={enabled} onCheckedChange={setEnabled} />
            <Label htmlFor="alerts-enabled">Send low stock emails</Label>
          </div>
          <div className="space-y-2">
            <Label htmlFor="alert-address">Send To</Label>
            <Input id="alert-address" type="email" required value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy !== null}>
              {busy === "save" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
            <Button type="button" variant="outline" disabled={busy !== null || !status?.configured} onClick={() => void handleTest()}>
              {busy === "test" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save and Send Test Email
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function RoleSelect({ id, value, onChange }: { id: string; value: Role; onChange: (role: Role) => void }) {
  return (
    <Select value={value} onValueChange={(role) => onChange(role as Role)}>
      <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>
        {Object.entries(roles).map(([role, text]) => <SelectItem key={role} value={role}>{text}</SelectItem>)}
      </SelectContent>
    </Select>
  )
}

function UsersPanel({ ownUsername }: { ownUsername: string }) {
  const [users, setUsers] = useState<UserAccount[] | null>(null)
  const [isAdding, setIsAdding] = useState(false)
  const [editing, setEditing] = useState<UserAccount | null>(null)
  const [resetting, setResetting] = useState<UserAccount | null>(null)

  const load = () => UserAPI.getUsers().then(setUsers).catch(showError)

  useEffect(() => {
    void load()
  }, [])

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="space-y-1.5">
          <CardTitle>Users</CardTitle>
          <CardDescription>Give each person their own account.</CardDescription>
        </div>
        <Button onClick={() => setIsAdding(true)}><Plus className="mr-2 h-4 w-4" />New User</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Username</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users === null && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Loading users...</TableCell></TableRow>
            )}
            {users?.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="font-medium">
                  {user.fullName ?? "-"}{user.username === ownUsername && <span className="text-muted-foreground"> (you)</span>}
                </TableCell>
                <TableCell>{user.username}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{roleNames[user.role]}</TableCell>
                <TableCell><Badge variant={user.active ? "outline" : "secondary"}>{user.active ? "Active" : "Deactivated"}</Badge></TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Change role or access" onClick={() => setEditing(user)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Reset password" onClick={() => setResetting(user)}>
                    <KeyRound className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      {isAdding && <NewUserDialog onClose={() => setIsAdding(false)} onSaved={load} />}
      {editing && (
        <EditUserDialog
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void load()
            // The admin may have changed their own role.
            if (editing.username === ownUsername) void refreshAppState().catch(showError)
          }}
        />
      )}
      {resetting && <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />}
    </Card>
  )
}

interface FormDialogProps {
  title: string
  description?: string
  submitLabel: string
  /** Throws to keep the dialog open and show the message. */
  onSubmit: () => Promise<void>
  onClose: () => void
  children: React.ReactNode
}

function FormDialog({ title, description, submitLabel, onSubmit, onClose, children }: FormDialogProps) {
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSaving(true)
    try {
      await onSubmit()
      onClose()
    } catch (error) {
      showError(error)
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[520px]" {...(description ? {} : { "aria-describedby": undefined })}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function NewUserDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ fullName: "", username: "", email: "", phoneNumber: "", password: "" })
  const [role, setRole] = useState<Role>("STAFF")
  const fields = [
    { key: "fullName", label: "Full Name", type: "text", required: true },
    { key: "username", label: "Username", type: "text", required: true },
    { key: "email", label: "Email", type: "email", required: true },
    { key: "phoneNumber", label: "Phone Number", type: "text", required: false },
    { key: "password", label: "Password (at least 6 characters)", type: "password", required: true },
  ] as const

  return (
    <FormDialog
      title="New User"
      description="Give the username and password to the person yourself. They can change the password in their profile."
      submitLabel="Add User"
      onClose={onClose}
      onSubmit={async () => {
        await UserAPI.createUser({ ...form, role })
        toast.success(`${form.fullName} can now log in`)
        onSaved()
      }}
    >
      {fields.map(({ key, label, type, required }) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={`user-${key}`}>{label}</Label>
          <Input
            id={`user-${key}`}
            type={type}
            required={required}
            minLength={type === "password" ? 6 : undefined}
            autoComplete={type === "password" ? "new-password" : "off"}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
        </div>
      ))}
      <div className="space-y-2">
        <Label htmlFor="user-role">Role</Label>
        <RoleSelect id="user-role" value={role} onChange={setRole} />
      </div>
    </FormDialog>
  )
}

function EditUserDialog({ user, onClose, onSaved }: { user: UserAccount; onClose: () => void; onSaved: () => void }) {
  const [role, setRole] = useState(user.role)
  const [active, setActive] = useState(user.active)

  return (
    <FormDialog
      title={`Access for ${user.fullName ?? user.username}`}
      submitLabel="Save"
      onClose={onClose}
      onSubmit={async () => {
        await UserAPI.updateUser(user.id, { role, active })
        toast.success("User updated")
        onSaved()
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="edit-role">Role</Label>
        <RoleSelect id="edit-role" value={role} onChange={setRole} />
      </div>
      <div className="flex items-center gap-2">
        <Switch id="edit-active" checked={active} onCheckedChange={setActive} />
        <Label htmlFor="edit-active">Can log in</Label>
      </div>
    </FormDialog>
  )
}

function ResetPasswordDialog({ user, onClose }: { user: UserAccount; onClose: () => void }) {
  const [password, setPassword] = useState("")

  return (
    <FormDialog
      title={`New password for ${user.fullName ?? user.username}`}
      description="Their old password stops working."
      submitLabel="Reset Password"
      onClose={onClose}
      onSubmit={async () => {
        await UserAPI.resetPassword(user.id, password)
        toast.success("Password reset")
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="reset-password">New Password (at least 6 characters)</Label>
        <Input id="reset-password" type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
    </FormDialog>
  )
}

function TaxPanel() {
  const { taxRules } = useAppState()
  const [editing, setEditing] = useState<TaxRule | "new" | null>(null)

  const reload = async () => setAppState({ taxRules: await SettingsAPI.getTaxRules() })

  const run = async (action: Promise<unknown>) => {
    try {
      await action
      await reload()
    } catch (error) {
      showError(error)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="space-y-1.5">
          <CardTitle>Tax Rules</CardTitle>
          <CardDescription>
            Active rules are added together and charged on new invoices and purchase orders. Saved invoices and placed orders keep their tax.
          </CardDescription>
        </div>
        <Button onClick={() => setEditing("new")}><Plus className="mr-2 h-4 w-4" />New Tax Rule</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead>Applies To</TableHead>
              <TableHead>Active</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {taxRules.length === 0 && (
              <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No tax rules, so no tax is charged</TableCell></TableRow>
            )}
            {taxRules.map(({ id, ...rule }) => (
              <TableRow key={id}>
                <TableCell className="font-medium">{rule.name}</TableCell>
                <TableCell className="text-right tabular-nums">{rule.rate}%</TableCell>
                <TableCell>{taxScopes[rule.appliesTo]}</TableCell>
                <TableCell>
                  <Switch
                    aria-label={`${rule.name} active`}
                    checked={rule.active}
                    onCheckedChange={(active) => void run(SettingsAPI.updateTaxRule(id, { ...rule, active }))}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8" title="Edit" onClick={() => setEditing({ id, ...rule })}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    title="Delete"
                    onClick={() => window.confirm(`Delete the tax rule "${rule.name}"?`) && void run(SettingsAPI.deleteTaxRule(id))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      {editing && <TaxRuleDialog rule={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </Card>
  )
}

function TaxRuleDialog({ rule, onClose, onSaved }: { rule: TaxRule | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(rule?.name ?? "")
  const [rate, setRate] = useState(rule ? String(rule.rate) : "")
  const [appliesTo, setAppliesTo] = useState<TaxAppliesTo>(rule?.appliesTo ?? "BOTH")

  return (
    <FormDialog
      title={rule ? "Edit Tax Rule" : "New Tax Rule"}
      submitLabel="Save Tax Rule"
      onClose={onClose}
      onSubmit={async () => {
        const data: TaxRuleRequest = { name: name.trim(), rate: Number(rate), appliesTo, active: rule?.active ?? true }
        await (rule ? SettingsAPI.updateTaxRule(rule.id, data) : SettingsAPI.createTaxRule(data))
        await onSaved()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="tax-name">Name</Label>
          <Input id="tax-name" required placeholder="VAT" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tax-rate">Rate (%)</Label>
          <Input id="tax-rate" type="number" required min={0.01} max={100} step={0.01} value={rate} onChange={(e) => setRate(e.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tax-scope">Applies To</Label>
        <Select value={appliesTo} onValueChange={(value) => setAppliesTo(value as TaxAppliesTo)}>
          <SelectTrigger id="tax-scope" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(taxScopes).map(([scope, text]) => <SelectItem key={scope} value={scope}>{text}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </FormDialog>
  )
}
