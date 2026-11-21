import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/danger")({
  beforeLoad: () => {
    throw redirect({
      to: "/config/danger",
    })
  },
})
