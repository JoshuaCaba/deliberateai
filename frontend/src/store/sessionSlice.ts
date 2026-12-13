import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

export interface Exercise {
  id: string
  prompt: string
  initialCode: string
  difficulty: number
  category?: string
}

export interface SessionState {
  sessionId: string | null
  technology: string | null
  layoutMode: "SINGLE_COLUMN" | "SPLIT_SCREEN"
  botState: "IDLE" | "SPEAKING" | "THINKING"
  botMessage: string
  currentExercise: Exercise | null
  elapsedSeconds: number
  isTimerActive: boolean
  sessionEnded: boolean
}

const initialState: SessionState = {
  sessionId: null,
  technology: null,
  layoutMode: "SINGLE_COLUMN",
  botState: "IDLE",
  botMessage: "",
  currentExercise: null,
  elapsedSeconds: 0,
  isTimerActive: false,
  sessionEnded: false,
}

export const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    initSession: (
      state,
      action: PayloadAction<{ sessionId: string; technology: string }>,
    ) => {
      state.sessionId = action.payload.sessionId
      state.technology = action.payload.technology
      state.layoutMode = "SINGLE_COLUMN"
      state.botState = "IDLE"
      state.botMessage = ""
      state.currentExercise = null
      state.isTimerActive = false
      state.sessionEnded = false
      state.elapsedSeconds = 0
    },
    setLayoutMode: (
      state,
      action: PayloadAction<"SINGLE_COLUMN" | "SPLIT_SCREEN">,
    ) => {
      state.layoutMode = action.payload
    },
    setBotState: (
      state,
      action: PayloadAction<{
        state: "IDLE" | "SPEAKING" | "THINKING"
        message?: string
      }>,
    ) => {
      state.botState = action.payload.state
      if (action.payload.message !== undefined) {
        state.botMessage = action.payload.message
      }
    },
    setExercise: (state, action: PayloadAction<Exercise>) => {
      state.currentExercise = action.payload
      state.layoutMode = "SPLIT_SCREEN"
    },
    tickTimer: (state) => {
      state.elapsedSeconds += 1
      if (state.elapsedSeconds >= 1800) {
        state.isTimerActive = false
        state.layoutMode = "SINGLE_COLUMN"
      }
    },
    startTimer: (state) => {
      state.isTimerActive = true
    },
    endSession: (state) => {
      state.sessionEnded = true
      state.isTimerActive = false
      state.layoutMode = "SINGLE_COLUMN"
    },
    resetSession: () => initialState,
  },
})

export const {
  initSession,
  setLayoutMode,
  setBotState,
  setExercise,
  tickTimer,
  startTimer,
  endSession,
  resetSession,
} = sessionSlice.actions

export default sessionSlice.reducer
