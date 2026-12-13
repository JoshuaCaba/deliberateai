"use client"
import type { OrbState } from "@/registry/lib/orb-state"
import { useAudioLevel } from "@/registry/lib/use-audio-level"
import { DitherOrb } from "@/registry/orbe/dither-orb/dither-orb"

interface VoiceOrbProps {
  state?: OrbState
  size?: number
  className?: string
}

export function VoiceOrb({ state = "idle", size, className }: VoiceOrbProps) {
  const { levelRef } = useAudioLevel(state === "listening")

  return (
    <DitherOrb
      state={state}
      size={size}
      levelRef={levelRef}
      className={`${className}`}
    />
  )
}
