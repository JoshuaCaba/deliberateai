import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useRouterState,
} from "@tanstack/react-router"
import { AlertTriangle, Shield, User as UserIcon } from "lucide-react"

import { AppNavbar } from "@/components/Common/AppNavbar"
import { Footer } from "@/components/Common/Footer"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/config")({
  beforeLoad: async () => {
    if (!isLoggedIn()) {
      throw redirect({
        to: "/login",
      })
    }
  },
  head: () => ({
    meta: [
      {
        title: "Configuration - Deliberate AI",
      },
    ],
  }),
  component: ConfigLayout,
})

function ConfigLayout() {
  const { user } = useAuth()
  const routerState = useRouterState()
  const currentPath = routerState.location.pathname

  const displayName = user?.full_name || user?.email || "User"
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase()

  const navItems = [
    {
      title: "Account details",
      href: "/config/account",
      icon: UserIcon,
      danger: false,
    },
    {
      title: "Security",
      href: "/config/security",
      icon: Shield,
      danger: false,
    },
    {
      title: "Danger Zone",
      href: "/config/danger",
      icon: AlertTriangle,
      danger: true,
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <AppNavbar />

      <main className="flex-1 px-6 py-8 md:px-12 lg:px-16">
        <div className="mx-auto max-w-6xl space-y-8">
          {/* Title of Configuration at the left */}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Configuration</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Manage your personal preferences, security settings, and account
              details.
            </p>
          </div>

          {/* Section contains two columns */}
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            {/* First column: Sidebar */}
            <aside className="md:col-span-4 lg:col-span-3">
              <div className="flex flex-col gap-6 rounded-xl border bg-card p-5">
                {/* Profile picture and full name of the user */}
                <div className="flex items-center gap-3 pb-2 border-b">
                  <Avatar className="h-12 w-12 border">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold text-base">
                      {initials || <UserIcon className="h-5 w-5" />}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-sm">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user?.email}
                    </p>
                  </div>
                </div>

                {/* Sidebar Navigation */}
                <nav className="flex flex-col space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon
                    const isActive = currentPath === item.href

                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          item.danger
                            ? isActive
                              ? "bg-destructive/10 text-destructive font-semibold"
                              : "text-destructive/80 hover:bg-destructive/10 hover:text-destructive"
                            : isActive
                              ? "bg-secondary text-foreground font-semibold"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4",
                            item.danger
                              ? "text-destructive"
                              : "text-muted-foreground",
                            isActive && !item.danger && "text-foreground",
                          )}
                        />
                        <span>{item.title}</span>
                      </Link>
                    )
                  })}
                </nav>
              </div>
            </aside>

            {/* Second column: Main content changing according to clicked option */}
            <section className="md:col-span-8 lg:col-span-9">
              <div className="rounded-xl border bg-card p-6 md:p-8">
                <Outlet />
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
