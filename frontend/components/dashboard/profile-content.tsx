"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/dashboard/page-parts"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ProfileAPI, Role, UserProfile } from "@/lib/api/userAPI"
import { setAppState, useAppState } from "@/lib/app-state"
import { getInitials } from "@/lib/format"

const roleNames: Record<Role, string> = { ADMIN: "Admin", MANAGER: "Manager", STAFF: "Staff" }

export function ProfileContent() {
  const { profile, settings } = useAppState()
  if (!profile) return <p className="text-muted-foreground">Loading profile...</p>

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Profile" />
      <Card>
        <CardContent className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-semibold text-primary-foreground">
            {getInitials(profile.fullName ?? "")}
          </div>
          <div>
            <p className="text-lg font-semibold">{profile.fullName ?? profile.username}</p>
            <p className="text-sm text-muted-foreground">
              {profile.username}, {roleNames[profile.role]}{settings && ` at ${settings.companyName}`}
            </p>
          </div>
        </CardContent>
      </Card>
      <DetailsForm profile={profile} />
      <PasswordForm />
    </div>
  )
}

function DetailsForm({ profile }: { profile: UserProfile }) {
  const [form, setForm] = useState({
    fullName: profile.fullName ?? "",
    email: profile.email,
    phoneNumber: profile.phoneNumber ?? "",
  })
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSaving(true)
    try {
      setAppState({ profile: await ProfileAPI.update(form) })
      toast.success("Profile saved")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save your profile")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Personal Information</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="full-name">Full Name</Label>
            <Input id="full-name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
            </div>
          </div>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function PasswordForm() {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [isSaving, setIsSaving] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (next !== confirmation) {
      toast.error("The new passwords do not match")
      return
    }
    setIsSaving(true)
    try {
      await ProfileAPI.changePassword(current, next)
      toast.success("Password changed")
      setCurrent("")
      setNext("")
      setConfirmation("")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to change the password")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>Use at least 6 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current Password</Label>
            <Input id="current-password" type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input id="new-password" type="password" required minLength={6} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm New Password</Label>
              <Input id="confirm-password" type="password" required minLength={6} autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
            </div>
          </div>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Change Password
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
