"use client";
import { useState } from "react";
import type { OrbState } from "@/registry/lib/orb-state";
import { useAudioLevel } from "@/registry/lib/use-audio-level";
import { DitherOrb } from "@/registry/orbe/dither-orb/dither-orb";

export function VoiceOrb() {
  const [state, setState] = useState<OrbState>("idle");
  const { levelRef } = useAudioLevel(state === "listening");

  return <DitherOrb state={state} levelRef={levelRef} />;
}
