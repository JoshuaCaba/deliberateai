import { useQuery } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  redirect,
  useNavigate,
} from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  LogOut,
  Mic,
  Sparkles,
  Terminal,
  Volume2,
} from "lucide-react";
import * as React from "react";
import { Provider, useDispatch, useSelector } from "react-redux";

import { SessionsService } from "@/client";
import { CodeEditorPanel } from "@/components/Session/CodeEditorPanel";
import { useOrbTransition } from "@/components/Session/OrbTransitionProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isLoggedIn } from "@/hooks/useAuth";
import { usePosition } from "@/hooks/usePosition";
import { type RootState, store } from "@/store";
import {
  endSession,
  initSession,
  setBotState,
  setExercise,
  setLayoutMode,
  startTimer,
  tickTimer,
} from "@/store/sessionSlice";

export const Route = createFileRoute("/s/$id")({
  beforeLoad: async () => {
    if (!isLoggedIn()) {
      throw redirect({
        to: "/login",
      });
    }
  },
  head: () => ({
    meta: [
      {
        title: "Tutor Adaptativo - Deliberate AI",
      },
    ],
  }),
  component: SessionPageWrapper,
});

function SessionPageWrapper() {
  return (
    <Provider store={store}>
      <SessionWorkspace />
    </Provider>
  );
}

function SessionWorkspace() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const ws = React.useRef<WebSocket | null>(null);
  const { ref: exerciseOrbTargetRef, position: exerciseOrbPosition } =
    usePosition();
  const { showSetup, reportExercisePosition, setOrbState } =
    useOrbTransition();

  const { data: sessionData } = useQuery({
    queryKey: ["session", id],
    queryFn: async () => {
      const res = await SessionsService.readSession({ path: { id } });
      return res.data;
    },
  });

  const tech = (sessionData?.technology || "python").toLowerCase();

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [lastEvaluation, setLastEvaluation] = React.useState<{
    passed: boolean;
    feedback: string;
    error_category?: string;
  } | null>(null);
  const [setupComplete, setSetupComplete] = React.useState(false);
  const [microphoneStatus, setMicrophoneStatus] = React.useState<
    "idle" | "checking" | "ready" | "error"
  >("idle");
  const [voiceStatus, setVoiceStatus] = React.useState<
    "idle" | "checking" | "ready" | "error"
  >("idle");

  const {
    layoutMode,
    botState,
    botMessage,
    currentExercise,
    elapsedSeconds,
    isTimerActive,
    sessionEnded,
  } = useSelector((state: RootState) => state.session);

  // 1. Control del temporizador de 30 minutos (1800 segundos)
  React.useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerActive && elapsedSeconds < 1800) {
      interval = setInterval(() => {
        dispatch(tickTimer());
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerActive, elapsedSeconds, dispatch]);

  // 2. Conexión WebSocket interactiva
  React.useEffect(() => {
    dispatch(initSession({ sessionId: id, technology: tech }));

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    // Route to FastAPI port 8000 when developing with Vite dev server on 5173
    const host =
      window.location.port === "5173"
        ? `${window.location.hostname}:8000`
        : window.location.host;
    const wsUrl = `${protocol}//${host}/ws/session/${id}`;

    const socket = new WebSocket(wsUrl);
    ws.current = socket;

    socket.onopen = () => {
      console.log(`[WebSocket] Conectado a la sesión ${id}`);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        switch (data.type) {
          case "BOT_STATUS":
            dispatch(setBotState({ state: "SPEAKING", message: data.message }));
            break;

          case "START_EXERCISE":
            dispatch(setExercise(data.exercise));
            dispatch(
              setBotState({ state: "IDLE", message: data.exercise.prompt }),
            );
            setLastEvaluation(null);
            break;

          case "NEXT_EXERCISE":
            setIsSubmitting(false);
            if (data.evaluation) {
              setLastEvaluation(data.evaluation);
            }
            dispatch(setExercise(data.exercise));
            dispatch(
              setBotState({
                state: data.evaluation?.passed ? "SPEAKING" : "THINKING",
                message: data.exercise.prompt,
              }),
            );
            break;

          case "SESSION_TIMEOUT":
            setIsSubmitting(false);
            dispatch(setLayoutMode("SINGLE_COLUMN"));
            dispatch(setBotState({ state: "SPEAKING", message: data.message }));
            break;

          case "TERMINATE_SUCCESS":
            dispatch(endSession());
            navigate({ to: "/dashboard" });
            break;

          default:
            break;
        }
      } catch (err) {
        console.error("Error al procesar mensaje de WebSocket:", err);
      }
    };

    socket.onerror = (err) => {
      console.error("[WebSocket Error]", err);
    };

    socket.onclose = () => {
      console.log("[WebSocket] Conexión cerrada.");
    };

    return () => {
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    };
  }, [id, dispatch, navigate, tech]);

  const handleUserReady = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "USER_READY" }));
      dispatch(startTimer());
      dispatch(
        setBotState({
          state: "THINKING",
          message: "Generando ejercicio adaptativo a tu perfil...",
        }),
      );
    }
  };

  const handleMicrophoneCheck = async () => {
    setMicrophoneStatus("checking");
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicrophoneStatus("error");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setMicrophoneStatus("ready");
    } catch (error) {
      console.error("[Microphone Check]", error);
      setMicrophoneStatus("error");
    }
  };

  const handleVoiceCheck = () => {
    if (
      !("speechSynthesis" in window) ||
      !("SpeechSynthesisUtterance" in window)
    ) {
      setVoiceStatus("error");
      return;
    }

    setVoiceStatus("checking");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      "Prueba de voz. Puedes escucharme claramente.",
    );
    utterance.lang = "es-ES";
    utterance.rate = 0.95;
    utterance.onend = () => setVoiceStatus("ready");
    utterance.onerror = () => setVoiceStatus("error");
    window.speechSynthesis.speak(utterance);
  };

  const orbState =
    botState === "SPEAKING"
      ? "speaking"
      : botState === "THINKING"
        ? "thinking"
        : "idle";

  React.useEffect(() => {
    showSetup();
  }, [showSetup]);

  React.useEffect(() => {
    setOrbState(orbState);
  }, [orbState, setOrbState]);

  React.useEffect(() => {
    if (
      layoutMode === "SPLIT_SCREEN" &&
      currentExercise &&
      exerciseOrbPosition
    ) {
      reportExercisePosition(exerciseOrbPosition);
    }
  }, [
    currentExercise,
    exerciseOrbPosition,
    layoutMode,
    reportExercisePosition,
  ]);

  const handleCodeSubmit = (code: string) => {
    if (
      !currentExercise ||
      !ws.current ||
      ws.current.readyState !== WebSocket.OPEN
    )
      return;
    setIsSubmitting(true);
    dispatch(
      setBotState({
        state: "THINKING",
        message: "Analizando y validando tu solución...",
      }),
    );

    ws.current.send(
      JSON.stringify({
        type: "SUBMIT_ANSWER",
        code,
        exercise_id: currentExercise.id,
        session_elapsed_seconds: elapsedSeconds,
        time_taken_seconds: 30,
        prompt: currentExercise.prompt,
      }),
    );
  };

  const handleCloseSession = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "CLOSE_SESSION" }));
    } else {
      navigate({ to: "/dashboard" });
    }
    dispatch(endSession());
  };

  const remainingSeconds = Math.max(0, 1800 - elapsedSeconds);
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  return (
    <div className="flex h-screen w-full flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* Top Header Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/90 px-6 backdrop-blur">
        <div className="flex items-center gap-4">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <Link to="/dashboard">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              It's time to improve your coding abilities!
            </Link>
          </Button>

          <div className="hidden sm:flex items-center gap-2">
            <span className="font-semibold text-sm">
              {sessionData?.title || "Evaluación Adaptativa"}
            </span>
            <Badge
              variant="outline"
              className="border-primary/40 bg-primary/10 text-primary text-xs uppercase font-mono tracking-wider"
            >
              {tech}
            </Badge>
          </div>
        </div>

        {/* 30-Minute Countdown Timer */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-sm shadow-inner">
            <Clock className="h-4 w-4 text-amber-400" />
            <span className="text-slate-400 text-xs">Tiempo:</span>
            <span
              className={
                remainingSeconds < 300
                  ? "text-red-400 font-bold"
                  : "text-amber-400 font-bold"
              }
            >
              {formattedTime}
            </span>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCloseSession}
            className="text-xs text-slate-400 hover:text-red-400 hover:bg-red-950/20"
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Salir
          </Button>
        </div>
      </header>

      {/* Main Dynamic View (Single Column vs Split Screen) */}
      <main className="flex-1 overflow-hidden p-4 md:p-6">
        {!sessionEnded && !setupComplete ? (
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col items-center justify-center animate-in fade-in duration-500">
            {/* Keeps the setup layout space reserved for the root-owned orb. */}
            <div
              className="mb-3 flex h-44 items-center justify-center md:h-52"
              aria-hidden="true"
            />

            <div className="mb-5 text-center">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.24em] text-cyan-400">
                Antes de comenzar
              </p>
              <h1 className="text-2xl font-bold text-slate-100 md:text-3xl">
                Prepara tu audio y voz
              </h1>
            </div>

            <div className="grid w-full max-w-3xl grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-400">
                    <Mic className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-slate-100">Micrófono</h2>
                    <p className="text-xs text-slate-400">
                      Permite el acceso al audio
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleMicrophoneCheck}
                  disabled={microphoneStatus === "checking"}
                  className="w-full border-slate-700 bg-slate-950 text-slate-200"
                >
                  {microphoneStatus === "checking"
                    ? "Comprobando..."
                    : microphoneStatus === "ready"
                      ? "Micrófono listo"
                      : "Comprobar micrófono"}
                </Button>
                {microphoneStatus === "ready" && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Permiso concedido
                  </p>
                )}
                {microphoneStatus === "error" && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Revisa los permisos y vuelve a intentarlo
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-500/10 text-violet-400">
                    <Volume2 className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-slate-100">Altavoces</h2>
                    <p className="text-xs text-slate-400">
                      Escucha la voz del tutor
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleVoiceCheck}
                  disabled={voiceStatus === "checking"}
                  className="w-full border-slate-700 bg-slate-950 text-slate-200"
                >
                  {voiceStatus === "checking"
                    ? "Reproduciendo..."
                    : voiceStatus === "ready"
                      ? "Prueba completada"
                      : "Probar voz"}
                </Button>
                {voiceStatus === "ready" && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Puedes escuchar al tutor
                  </p>
                )}
                {voiceStatus === "error" && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-red-400">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Ajusta el volumen o el dispositivo de salida
                  </p>
                )}
              </div>
            </div>

            <Button
              type="button"
              size="lg"
              onClick={() => {
                setSetupComplete(true);
                handleUserReady();
              }}
              disabled={microphoneStatus !== "ready" || voiceStatus !== "ready"}
              className="mt-5 h-12 px-8 text-base font-semibold bg-blue-600 hover:bg-blue-500 text-white disabled:bg-slate-800 disabled:text-slate-500"
            >
              Comenzar sesión
            </Button>
          </div>
        ) : layoutMode === "SINGLE_COLUMN" ? (
          /* Modo Columna Única (Ready Check & Wrap-up) */
          <div className="flex h-full w-full flex-col items-center justify-center text-center max-w-2xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div
              className="relative flex h-[240px] w-[240px] items-center justify-center"
              aria-hidden="true"
            >
              <div className="h-[208px] w-[208px]" />
            </div>

            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3.5 py-1 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-blue-500 animate-ping" />
                <span>Asistente Adaptativo • {botState}</span>
              </div>
              <p className="text-xl md:text-2xl font-medium text-slate-200 leading-relaxed">
                {botMessage ||
                  "Conectando con el asistente de evaluación técnica..."}
              </p>
            </div>

            {elapsedSeconds === 0 && !sessionEnded && (
              <Button
                type="button"
                size="lg"
                onClick={handleUserReady}
                className="h-12 px-8 text-base font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/25 transition-all transform hover:scale-105"
              >
                ¡Estoy Listo para Comenzar!
              </Button>
            )}

            {(elapsedSeconds >= 1800 || sessionEnded) && (
              <Button
                type="button"
                size="lg"
                onClick={handleCloseSession}
                className="h-12 px-8 text-base font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition-all transform hover:scale-105"
              >
                Finalizar y Retornar al Dashboard
              </Button>
            )}
          </div>
        ) : (
          /* Modo Pantalla Dividida (Split Screen Didáctico) */
          <div className="grid h-full w-full grid-cols-1 gap-6 lg:grid-cols-12 animate-in fade-in duration-500">
            {/* Subsección Izquierda: Bot de Voz y Retroalimentación Didáctica */}
            <div className="flex flex-col items-center justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl lg:col-span-5 overflow-y-auto">
              <div className="flex w-full flex-col items-center space-y-4">
                <div className="py-2">
                  <div
                    ref={exerciseOrbTargetRef}
                    className="h-[150px] w-[150px]"
                    aria-hidden="true"
                  />
                </div>

                <div className="w-full space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                      Instrucción del Tutor
                    </span>
                    <Badge
                      variant="outline"
                      className="border-slate-700 bg-slate-800 text-[11px] text-slate-300"
                    >
                      Nivel {currentExercise?.difficulty || 1.0}
                    </Badge>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-4 text-sm text-slate-200 leading-relaxed shadow-inner">
                    {botMessage}
                  </div>
                </div>
              </div>

              {/* Status footer pill */}
              <div className="mt-4 flex w-full items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-800/80">
                <span className="flex items-center gap-1.5">
                  <Terminal className="h-3.5 w-3.5 text-blue-400" />
                  id: {currentExercise?.id || "waiting"}
                </span>
                <span>Estado: {botState}</span>
              </div>
            </div>

            {/* Subsección Derecha: Workspace de Resolución de Código */}
            <div className="flex h-full flex-col lg:col-span-7">
              <CodeEditorPanel
                initialCode={currentExercise?.initialCode || ""}
                onSubmit={handleCodeSubmit}
                isSubmitting={isSubmitting}
                technology={tech}
                lastEvaluation={lastEvaluation}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
