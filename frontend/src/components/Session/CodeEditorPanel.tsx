import { CheckCircle2, Code2, Play, RefreshCw, XCircle } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { LoadingButton } from "@/components/ui/loading-button"

interface CodeEditorPanelProps {
  initialCode: string
  onSubmit: (code: string) => void
  isSubmitting?: boolean
  technology?: string
  lastEvaluation?: {
    passed: boolean
    feedback: string
    error_category?: string
  } | null
}

export function CodeEditorPanel({
  initialCode,
  onSubmit,
  isSubmitting = false,
  technology = "python",
  lastEvaluation,
}: CodeEditorPanelProps) {
  const [code, setCode] = React.useState(initialCode || "")

  React.useEffect(() => {
    setCode(initialCode || "")
  }, [initialCode])

  const filename = React.useMemo(() => {
    const t = technology.toLowerCase()
    if (t.includes("python")) return "solution.py"
    if (t.includes("typescript")) return "solution.ts"
    if (t.includes("javascript")) return "solution.js"
    return "solution.txt"
  }, [technology])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Handle tab indenting
    if (e.key === "Tab") {
      e.preventDefault()
      const textarea = e.currentTarget
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const newCode = `${code.substring(0, start)}    ${code.substring(end)}`
      setCode(newCode)
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 4
      }, 0)
    }
  }

  const lines = code.split("\n")

  return (
    <div className="flex h-full w-full flex-col rounded-xl border border-slate-800 bg-slate-950 shadow-2xl overflow-hidden">
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <Code2 className="h-4 w-4 text-primary" />
          <span>{filename}</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-500">{lines.length} líneas</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setCode(initialCode || "")}
            className="h-7 text-xs text-slate-400 hover:text-slate-200"
            title="Resetear plantilla"
          >
            <RefreshCw className="mr-1 h-3.5 w-3.5" />
            Resetear
          </Button>

          <LoadingButton
            type="button"
            size="sm"
            loading={isSubmitting}
            onClick={() => onSubmit(code)}
            className="h-7 bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Play className="mr-1 h-3.5 w-3.5" />
            Enviar Solución
          </LoadingButton>
        </div>
      </div>

      {/* Editor Textarea with Line Numbers */}
      <div className="relative flex-1 flex overflow-hidden bg-slate-950 font-mono text-sm">
        {/* Line Numbers */}
        <div className="select-none border-r border-slate-800/80 bg-slate-900/30 px-3 py-4 text-right text-xs text-slate-600 font-mono">
          {lines.map((_, i) => (
            <div key={`line-${i + 1}`} className="leading-6">
              {i + 1}
            </div>
          ))}
        </div>

        {/* Code Input */}
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          className="flex-1 resize-none bg-transparent p-4 font-mono text-sm leading-6 text-slate-100 placeholder:text-slate-600 focus:outline-none"
          placeholder="# Escribe aquí tu implementación..."
        />
      </div>

      {/* Evaluation Feedback Banner */}
      {lastEvaluation && (
        <div
          className={`border-t p-4 text-xs font-sans transition-all ${
            lastEvaluation.passed
              ? "border-emerald-800/60 bg-emerald-950/40 text-emerald-300"
              : "border-amber-800/60 bg-amber-950/40 text-amber-300"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {lastEvaluation.passed ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            )}
            <div className="space-y-1">
              <p className="font-semibold text-sm">
                {lastEvaluation.passed
                  ? "¡Ejercicio Aprobado!"
                  : `Observación: ${lastEvaluation.error_category || "Revisión técnica requerida"}`}
              </p>
              <p className="text-slate-300 leading-relaxed">
                {lastEvaluation.feedback}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
export default CodeEditorPanel
