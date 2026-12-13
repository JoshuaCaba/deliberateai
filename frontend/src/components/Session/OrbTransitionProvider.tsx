import { useRouterState } from "@tanstack/react-router"
import * as React from "react"

import { VoiceOrb } from "@/components/Session/VoiceOrb"
import type { ElementPosition } from "@/hooks/usePosition"
import type { OrbState } from "@/registry/lib/orb-state"

const ORB_BASE_SIZE = 208
const DASHBOARD_ORB_SIZE = 128
const EXERCISE_ORB_SIZE = 150

type OrbStage =
  | "hidden"
  | "dashboard"
  | "entering-session"
  | "setup"
  | "exercise"

type OrbTarget = {
  centerX: number
  centerY: number
  size: number
}

type OrbTransitionContextValue = {
  reportDashboardPosition: (position: ElementPosition) => void
  beginSession: () => void
  showSetup: () => void
  reportExercisePosition: (position: ElementPosition) => void
  setOrbState: (state: OrbState) => void
}

const OrbTransitionContext =
  React.createContext<OrbTransitionContextValue | null>(null)

function centeredTarget(size: number): OrbTarget {
  return {
    centerX: window.innerWidth / 2,
    centerY: window.innerHeight / 2,
    size,
  }
}

function targetFromPosition(
  position: ElementPosition,
  size: number,
): OrbTarget {
  return {
    centerX: position.x + position.width / 2,
    centerY: position.y + position.height / 2,
    size,
  }
}

export function OrbTransitionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const stageRef = React.useRef<OrbStage>("hidden")
  const [stage, setStage] = React.useState<OrbStage>("hidden")
  const [animate, setAnimate] = React.useState(false)
  const [target, setTarget] = React.useState<OrbTarget>({
    centerX: 0,
    centerY: 0,
    size: ORB_BASE_SIZE,
  })
  const [orbState, setOrbState] = React.useState<OrbState>("idle")

  const reportDashboardPosition = React.useCallback(
    (position: ElementPosition) => {
      if (
        stageRef.current === "entering-session" ||
        stageRef.current === "setup"
      ) {
        return
      }

      const isInitialPosition = stageRef.current === "hidden"
      setAnimate(!isInitialPosition)
      stageRef.current = "dashboard"
      setStage("dashboard")
      setOrbState("idle")
      setTarget(targetFromPosition(position, DASHBOARD_ORB_SIZE))

      if (isInitialPosition) {
        requestAnimationFrame(() => setAnimate(true))
      }
    },
    [],
  )

  const beginSession = React.useCallback(() => {
    setAnimate(true)
    stageRef.current = "entering-session"
    setStage("entering-session")
    setOrbState("idle")
    setTarget(centeredTarget(ORB_BASE_SIZE))
  }, [])

  const showSetup = React.useCallback(() => {
    setAnimate(stageRef.current !== "hidden")
    stageRef.current = "setup"
    setStage("setup")
    setOrbState("idle")
    setTarget(centeredTarget(ORB_BASE_SIZE))
  }, [])

  const reportExercisePosition = React.useCallback(
    (position: ElementPosition) => {
      if (stageRef.current !== "setup" && stageRef.current !== "exercise") {
        return
      }

      setAnimate(true)
      stageRef.current = "exercise"
      setStage("exercise")
      setTarget(targetFromPosition(position, EXERCISE_ORB_SIZE))
    },
    [],
  )

  React.useEffect(() => {
    if (pathname.startsWith("/s/")) {
      showSetup()
    } else if (pathname !== "/dashboard") {
      stageRef.current = "hidden"
      setStage("hidden")
      setOrbState("idle")
    }
  }, [pathname, showSetup])

  React.useEffect(() => {
    const handleResize = () => {
      if (
        stageRef.current === "entering-session" ||
        stageRef.current === "setup"
      ) {
        setTarget(centeredTarget(ORB_BASE_SIZE))
      }
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const contextValue = React.useMemo(
    () => ({
      reportDashboardPosition,
      beginSession,
      showSetup,
      reportExercisePosition,
      setOrbState,
    }),
    [reportDashboardPosition, beginSession, showSetup, reportExercisePosition],
  )

  const visible = stage !== "hidden"
  const scale = target.size / ORB_BASE_SIZE

  return (
    <OrbTransitionContext.Provider value={contextValue}>
      <div className="orb-transition-layer" aria-hidden="true">
        <div
          className={`orb-transition ${
            animate ? "orb-transition-animated" : ""
          }`}
          data-orb-stage={stage}
          style={{
            left: target.centerX,
            top: target.centerY,
            opacity: visible ? 1 : 0,
            transform: `translate(-50%, -50%) scale(${scale})`,
          }}
        >
          <VoiceOrb state={orbState} size={ORB_BASE_SIZE} />
        </div>
      </div>
      {children}
    </OrbTransitionContext.Provider>
  )
}

export function useOrbTransition() {
  const context = React.useContext(OrbTransitionContext)
  if (!context) {
    throw new Error(
      "useOrbTransition must be used within an OrbTransitionProvider.",
    )
  }
  return context
}
