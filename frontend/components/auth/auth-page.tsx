"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Eye, EyeOff, Lock, Mail, User, Building, ArrowRight, ArrowLeft, Phone } from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { AuthAPI } from "@/lib/api/authAPI"

type AuthMode = "login" | "register"

export function AuthPage({ initialMode }: { initialMode: AuthMode }) {
  const [authMode, setAuthMode] = useState<AuthMode>(initialMode)
  const [registrationOpen, setRegistrationOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [identifier, setIdentifier] = useState("")
  const [fullName, setFullName] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [error, setError] = useState("")
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (token) {
      router.replace("/dashboard")
    }
  }, [router])

  useEffect(() => {
    AuthAPI.isRegistrationOpen()
      .then((open) => {
        setRegistrationOpen(open)
        if (!open) setAuthMode("login")
      })
      .catch((err: Error) => setError(err.message))
  }, [])

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      const isRegister = authMode === "register"

      if (isRegister && password.trim() !== confirmPassword.trim()) {
        throw new Error("Password and confirm password do not match")
      }

      const username = identifier.includes("@") ? identifier.split("@")[0] : identifier

      const { token } = isRegister
        ? await AuthAPI.register({
            username: username.trim(),
            fullName: fullName.trim(),
            companyName: companyName.trim(),
            email: identifier.trim(),
            phoneNumber: phoneNumber.trim(),
            password: password.trim(),
            confirmPassword: confirmPassword.trim(),
          })
        : await AuthAPI.login(identifier.trim(), password.trim())

      localStorage.setItem("token", token)
      router.push("/dashboard")
    } catch (err) {
      setError(err instanceof Error ? err.message : authMode === "register" ? "Registration failed" : "Login failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative flex items-center overflow-hidden bg-sidebar px-6 py-5 lg:flex-col lg:items-start lg:justify-between lg:p-12">
        <BrandLogo className="lg:h-12" />
        <Image
          src="/logo-mark.png"
          alt=""
          width={186}
          height={218}
          className="pointer-events-none absolute -bottom-24 -right-28 hidden w-[30rem] opacity-15 lg:block"
        />
        <div className="relative hidden max-w-md lg:block">
          <p className="text-4xl font-semibold leading-tight tracking-tight text-white">Know what you have, and what it earns.</p>
          <p className="mt-4 text-base text-sidebar-foreground">Stock, sales, purchases and reports for your business, in one place.</p>
        </div>
      </aside>

      <main className="flex justify-center px-4 py-10 sm:px-8 lg:items-center">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-semibold tracking-tight">{authMode === "login" ? "Welcome back" : "Create an account"}</h1>
          <p className="mb-8 mt-2 text-muted-foreground">
            {authMode === "login" ? "Log in to open your dashboard." : "The first account becomes the administrator."}
          </p>
            <form onSubmit={handleAuth} className="space-y-5">
              
              {/* Registration Specific Fields */}
              {authMode === "register" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fullname">Full Name</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="fullname"
                        type="text" 
                        placeholder="John Doe" 
                        className="h-11 pl-10"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company">Company Name</Label>
                    <div className="relative">
                      <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input 
                        id="company"
                        type="text" 
                        placeholder="Acme Corp" 
                        className="h-11 pl-10"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 555 123 4567"
                        className="h-11 pl-10"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Shared Fields */}
              <div className="space-y-2">
                <Label htmlFor="email">
                  {authMode === "login" ? "Username" : "Email Address"}
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="email"
                    type={authMode === "login" ? "text" : "email"}
                    placeholder={authMode === "login" ? "admin" : "name@company.com"}
                    className="h-11 pl-10"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {authMode === "login" && (
                    <button
                      type="button"
                      className="text-sm font-medium text-brand hover:underline"
                      onClick={() => toast.info("Ask your administrator to reset your password under Settings > Users.")}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="password"
                    type={showPassword ? "text" : "password"} 
                    placeholder="••••••••" 
                    className="h-11 pl-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {authMode === "register" && (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      className="h-11 pl-10"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              {/* Form Footer / Submit */}
              {authMode === "register" && (
                <div className="flex items-center gap-2 pt-1">
                  <Checkbox id="terms" required />
                  <label htmlFor="terms" className="cursor-pointer text-sm text-muted-foreground">I agree to the Terms of Service</label>
                </div>
              )}

              <Button 
                type="submit" 
                className="h-11 w-full font-semibold"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Processing...
                  </div>
                ) : (
                  authMode === "login" ? "Log In" : "Register Account"
                )}
              </Button>

              {error && (
                <p className="text-sm text-destructive" role="alert">
                  {error}
                </p>
              )}
            </form>

            <div className="mt-8 pt-6 border-t border-border text-center">
              {authMode === "login" && !registrationOpen ? (
                <p className="text-sm text-muted-foreground">Need an account? Ask your administrator.</p>
              ) : authMode === "login" ? (
                <p className="text-sm text-muted-foreground">
                  New to the platform? {" "}
                  <button 
                    onClick={() => setAuthMode("register")}
                    className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
                  >
                    Create an account <ArrowRight className="h-3 w-3" />
                  </button>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Already have an account? {" "}
                  <button 
                    onClick={() => setAuthMode("login")}
                    className="font-semibold text-brand hover:underline inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="h-3 w-3" /> Back to login
                  </button>
                </p>
              )}
            </div>
        </div>
      </main>
    </div>
  )
}
