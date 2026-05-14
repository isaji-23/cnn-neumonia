import type { PredictionResponse } from '../lib/api'

interface Props {
  result: PredictionResponse
}

const BORDERLINE_MARGIN = 0.1

export function ResultPanel({ result }: Props) {
  const isPneumonia = result.prediction === 'PNEUMONIA'
  const probaPct = result.probability * 100
  const probaPctStr = probaPct.toFixed(1)
  const distance = Math.abs(result.probability - result.threshold)
  const borderline = distance < BORDERLINE_MARGIN

  let confidenceLabel: string
  let confidenceColor: string
  if (distance >= 0.35) {
    confidenceLabel = 'Confianza alta'
    confidenceColor = 'text-emerald-300'
  } else if (distance >= 0.15) {
    confidenceLabel = 'Confianza moderada'
    confidenceColor = 'text-amber-300'
  } else {
    confidenceLabel = 'Confianza baja'
    confidenceColor = 'text-red-300'
  }

  return (
    <div
      className={`
        flex flex-wrap items-stretch gap-0 rounded-xl border overflow-hidden
        ${isPneumonia
          ? 'border-red-900/60 bg-red-950/15'
          : 'border-emerald-900/60 bg-emerald-950/10'}
      `}
      aria-live="polite"
    >
      {/* Verdict block */}
      <div
        className={`
          flex items-center gap-3 px-5 py-4 shrink-0
          ${isPneumonia ? 'bg-red-950/40' : 'bg-emerald-950/30'}
        `}
      >
        <span
          className={`
            inline-flex items-center justify-center w-10 h-10 rounded-full text-xl font-bold
            ${isPneumonia
              ? 'bg-red-500/20 text-red-300 ring-1 ring-red-500/40'
              : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'}
          `}
          aria-hidden
        >
          {isPneumonia ? '!' : '✓'}
        </span>
        <div className="leading-tight">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400">
            Predicción
          </p>
          <p
            className={`
              text-xl font-bold
              ${isPneumonia ? 'text-red-200' : 'text-emerald-200'}
            `}
          >
            {result.prediction}
          </p>
        </div>
        {borderline && (
          <span
            className="ml-2 inline-flex items-center rounded-md border border-amber-700/60 bg-amber-950/50 px-2 py-0.5 text-[11px] font-medium text-amber-300"
            title={`Probabilidad a menos de ${BORDERLINE_MARGIN.toFixed(2)} del umbral. Revisar manualmente.`}
          >
            ⚠ borderline
          </span>
        )}
      </div>

      {/* Probability bar */}
      <div className="flex-1 min-w-[260px] px-5 py-4 border-l border-neutral-800/60">
        <div className="flex items-baseline justify-between mb-1.5">
          <span className="text-[10px] uppercase tracking-wider text-neutral-400">
            Probabilidad de neumonía
          </span>
          <span className="text-xl font-mono text-neutral-100 tabular-nums">
            {probaPctStr}<span className="text-sm text-neutral-400">%</span>
          </span>
        </div>
        <div className="relative w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${isPneumonia ? 'bg-red-500' : 'bg-emerald-500'}`}
            style={{ width: `${probaPct}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-cyan-300 shadow-[0_0_4px_rgba(103,232,249,0.8)] transition-all duration-500"
            style={{ left: `${result.threshold * 100}%` }}
            title={`Umbral: ${result.threshold.toFixed(2)}`}
          />
        </div>
        <div className="flex justify-between text-[10px] text-neutral-500 mt-1 font-mono tabular-nums">
          <span>0%</span>
          <span className="text-cyan-400">
            umbral {(result.threshold * 100).toFixed(0)}%
          </span>
          <span>100%</span>
        </div>
      </div>

      {/* Confidence block */}
      <div className="px-5 py-4 border-l border-neutral-800/60 flex flex-col justify-center min-w-[140px]">
        <p className="text-[10px] uppercase tracking-wider text-neutral-400 mb-0.5">
          Confianza
        </p>
        <p className={`text-sm font-semibold ${confidenceColor}`}>
          {confidenceLabel}
        </p>
        <p className="text-[11px] font-mono text-neutral-500 tabular-nums mt-0.5">
          margen ±{(distance * 100).toFixed(1)} pp
        </p>
      </div>
    </div>
  )
}
