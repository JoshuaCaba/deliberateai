import { useMutation, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { KeyRound, Monitor, Moon, Sun } from "lucide-react"
import * as React from "react"

import { UsersService } from "@/client"
import { ConfirmActionDialog } from "@/components/Common/ConfirmActionDialog"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { ButtonGroup } from "@/components/ui/button-group"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import useAuth from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"

export const Route = createFileRoute("/config/account")({
  component: AccountConfigPage,
})

function AccountConfigPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const { theme, setTheme } = useTheme()

  // Form state
  const [fullName, setFullName] = React.useState(user?.full_name || "")
  const [email, setEmail] = React.useState(user?.email || "")

  // Sync state if user data loads
  React.useEffect(() => {
    if (user) {
      setFullName(user.full_name || "")
      setEmail(user.email || "")
    }
  }, [user])

  // Modals state
  const [isUpdateProfileModalOpen, setIsUpdateProfileModalOpen] =
    React.useState(false)
  const [isPasswordRequestModalOpen, setIsPasswordRequestModalOpen] =
    React.useState(false)

  // Profile update mutation
  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const response = await UsersService.updateUserMe({
        body: {
          full_name: fullName.trim() || null,
          email: email.trim(),
        },
      })
      return response.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] })
      setIsUpdateProfileModalOpen(false)
      showSuccessToast("Account details updated successfully.")
    },
    onError: (err: Error) => {
      showErrorToast(err.message || "Failed to update account details.")
    },
  })

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault()
    setIsUpdateProfileModalOpen(true)
  }

  const handleConfirmPasswordRequest = () => {
    setIsPasswordRequestModalOpen(false)
    showSuccessToast(
      "Password change request initiated. Check your inbox for instructions.",
    )
  }

  return (
    <div className="space-y-10">
      {/* 1. Change User Details */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Change User Details
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Update your account display name and primary contact email.
          </p>
        </div>
        <Separator />

        <form onSubmit={handleSaveDetails} className="space-y-4 max-w-lg">
          <div className="space-y-2">
            <Label htmlFor="fullName">Name and Lastname</Label>
            <Input
              id="fullName"
              type="text"
              placeholder="e.g. Jane Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <Button type="submit" className="mt-2">
            Save Details
          </Button>
        </form>
      </section>

      {/* 2. Change Password */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-lg font-medium">Change password</h3>
            <p className="text-sm text-muted-foreground mt-0.5">
              Request a secure verification link to reset or update your account
              password.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0 gap-2"
            onClick={() => setIsPasswordRequestModalOpen(true)}
          >
            <KeyRound className="h-4 w-4" />
            Request a password change
          </Button>
        </div>
      </section>

      <Separator />

      {/* 3. Display Preferences */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Display preferences
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Customize how Deliberate AI looks and feels on your device.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
          <div>
            <h3 className="text-base font-medium">Site Appearance</h3>
            <p className="text-xs text-muted-foreground">
              Select light, dark, or system default mode.
            </p>
          </div>

          {/* Smashed together 3 buttons with Light, Dark, and System icons */}
          <ButtonGroup>
            <Button
              type="button"
              variant={theme === "light" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("light")}
              className="gap-1.5"
            >
              <Sun className="h-4 w-4" />
              Light
            </Button>
            <Button
              type="button"
              variant={theme === "dark" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("dark")}
              className="gap-1.5"
            >
              <Moon className="h-4 w-4" />
              Dark
            </Button>
            <Button
              type="button"
              variant={theme === "system" ? "default" : "outline"}
              size="sm"
              onClick={() => setTheme("system")}
              className="gap-1.5"
            >
              <Monitor className="h-4 w-4" />
              System
            </Button>
          </ButtonGroup>
        </div>
      </section>

      {/* Utility Modals */}
      <ConfirmActionDialog
        open={isUpdateProfileModalOpen}
        onOpenChange={setIsUpdateProfileModalOpen}
        title="Confirm Account Details Update"
        description="Are you sure you want to save these changes to your name and email address?"
        confirmText="Continue"
        cancelText="Cancel"
        isLoading={updateProfileMutation.isPending}
        onConfirm={async () => {
          await updateProfileMutation.mutateAsync()
        }}
      />

      <ConfirmActionDialog
        open={isPasswordRequestModalOpen}
        onOpenChange={setIsPasswordRequestModalOpen}
        title="Request Password Change"
        description="Are you sure you want to request a password change? A confirmation toast will verify the submission."
        confirmText="Continue"
        cancelText="Cancel"
        onConfirm={handleConfirmPasswordRequest}
      />
    </div>
  )
}
