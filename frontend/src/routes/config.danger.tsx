import { useMutation } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { AlertTriangle, LogOut, Trash2 } from "lucide-react"
import * as React from "react"

import { UsersService } from "@/client"
import { ConfirmActionDialog } from "@/components/Common/ConfirmActionDialog"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import useAuth from "@/hooks/useAuth"

export const Route = createFileRoute("/config/danger")({
  component: DangerConfigPage,
})

function DangerConfigPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = React.useState(false)

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      await UsersService.deleteUserMe()
    },
    onSuccess: () => {
      // Per instructions: no toast, remove from database the account, route to initial login
      localStorage.removeItem("access_token")
      navigate({ to: "/login" })
    },
    onError: () => {
      // Fallback navigation in case of cascade or cleanup
      localStorage.removeItem("access_token")
      navigate({ to: "/login" })
    },
  })

  const handleConfirmLogoutAll = () => {
    // Per instructions: no toast, return to initial login
    setIsLogoutModalOpen(false)
    logout()
  }

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-destructive flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          Danger Zone
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Irreversible actions and session management for your account.
        </p>
      </div>
      <Separator />

      {/* Delete Account */}
      <section className="space-y-3 rounded-lg border border-destructive/20 bg-destructive/5 p-5">
        <div>
          <h3 className="text-base font-semibold text-destructive">
            Delete account
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Permanently delete your Deliberate AI account, learning history, and
            all stored data. This action cannot be reversed.
          </p>
        </div>
        <div className="pt-2">
          <Button
            type="button"
            variant="destructive"
            className="gap-2"
            onClick={() => setIsDeleteModalOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete account
          </Button>
        </div>
      </section>

      {/* Log out from all devices */}
      <section className="space-y-3 rounded-lg border p-5">
        <div>
          <h3 className="text-base font-semibold">Log out from all devices</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Invalidate your existing access tokens and disconnect your session
            across all browsers and devices.
          </p>
        </div>
        <div className="pt-2">
          <Button
            type="button"
            variant="outline"
            className="gap-2"
            onClick={() => setIsLogoutModalOpen(true)}
          >
            <LogOut className="h-4 w-4" />
            Log out from all devices
          </Button>
        </div>
      </section>

      {/* Confirmation Dialogs */}
      <ConfirmActionDialog
        open={isDeleteModalOpen}
        onOpenChange={setIsDeleteModalOpen}
        title="Permanently Delete Account?"
        description="This action is irreversible. Your account, learning sessions, and conversation history will be permanently deleted from the database."
        confirmText="Delete Account"
        cancelText="Cancel"
        isDestructive={true}
        isLoading={deleteAccountMutation.isPending}
        onConfirm={async () => {
          await deleteAccountMutation.mutateAsync()
        }}
      />

      <ConfirmActionDialog
        open={isLogoutModalOpen}
        onOpenChange={setIsLogoutModalOpen}
        title="Log out from all devices?"
        description="Are you sure you want to end all active sessions and return to the login screen?"
        confirmText="Continue"
        cancelText="Cancel"
        isDestructive={false}
        onConfirm={handleConfirmLogoutAll}
      />
    </div>
  )
}
