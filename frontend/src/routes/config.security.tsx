import { createFileRoute } from "@tanstack/react-router"
import { MessageSquare, QrCode } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import useCustomToast from "@/hooks/useCustomToast"

export const Route = createFileRoute("/config/security")({
  component: SecurityConfigPage,
})

function SecurityConfigPage() {
  const { showSuccessToast } = useCustomToast()

  const handleEditClick = (type: string) => {
    showSuccessToast(`${type} setup modal placeholder opened.`)
  }

  const mfaMethods = [
    {
      id: "authenticator",
      title: "Authenticator App",
      description:
        "Use an authenticator application (Google Authenticator, 1Password, Authy) to generate secure verification codes.",
      icon: QrCode,
    },
    {
      id: "sms",
      title: "SMS Text Message",
      description:
        "Receive a single-use verification code sent directly via SMS to your confirmed mobile phone number.",
      icon: MessageSquare,
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">
          Two-factor Authentication (MFA)
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Add an extra layer of security to your account during login
          verification.
        </p>
      </div>
      <Separator />

      <div className="space-y-4">
        {mfaMethods.map((method) => {
          const Icon = method.icon

          return (
            <div
              key={method.id}
              className="flex w-full items-center justify-between gap-4 rounded-lg border bg-card/60 p-4 shadow-xs transition-colors hover:bg-card"
            >
              {/* 1st column: Icon */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-6 w-6" />
              </div>

              {/* 2nd column: Type of MFA and description (column displayed) */}
              <div className="flex flex-1 flex-col justify-center space-y-1">
                <h4 className="text-sm font-semibold leading-none">
                  {method.title}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {method.description}
                </p>
              </div>

              {/* 3rd column: Edit button */}
              <div className="shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditClick(method.title)}
                >
                  Edit
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
