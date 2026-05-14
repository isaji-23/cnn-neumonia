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
  if (distance >= 0.35) confidenceLabel = 'Confianza alta'
  else if (distance >= 0.15) confidenceLabel = 'Confianza moderada'
  else confidenceLabel = 'Confianza baja'

  return (
    <div className="space-y-4" aria-live="polite">
      <div
        className={`
          rounded-xl border p-5
          ${isPneumonia
            ? 'border-red-900/60 bg-red-950/30'
            : 'border-amber-900/60 bg-amber-950/20'}
        `}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-1">
              Predicción
            </p>
            <p
              className={`
                text-3xl font-bold
                ${isPneumonia ? 'text-red-300' : 'text-amber-200'}
              `}
            >
              {result.prediction}
            </p>
            <p className="text-sm text-neutral-400 mt-1">
              con umbral {result.threshold.toFixed(2)}
            </p>
          </div>
          {borderline && (
            <span
              className="shrink-0 inline-flex items-center gap-1 rounded-md border border-amber-700/60 bg-amber-950/50 px-2 py-1 text-xs font-medium text-amber-300"
              title={`Probabilidad cerca del umbral (±${BORDERLINE_MARGIN.toFixed(2)}). Revisar manualmente.`}
            >
              ⚠ Caso borderline
            </span>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-5">
        <div className="flex items-baseline justify-between mb-2">
          <p className="text-sm font-medium text-neutral-300">
            Probabilidad de neumonía
          </p>
          <span className="text-2xl font-mono text-neutral-100 tabular-nums">
            {probaPctStr}%
          </span>
        </div>

        <div className="relative w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              isPneumonia ? 'bg-red-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${probaPct}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-cyan-300 shadow-[0_0_4px_rgba(103,232,249,0.8)] transition-all duration-500"
            style={{ left: `${result.threshold * 100}%` }}
            title={`Umbral: ${result.threshold.toFixed(2)}`}
          />
        </div>

        <div className="flex justify-between text-xs text-neutral-400 mt-2">
          <span>0%</span>
          <span className="text-cyan-400">
            umbral {(result.threshold * 100).toFixed(0)}%
          </span>
          <span>100%</span>
        </div>

        <div className="mt-4 pt-4 border-t border-neutral-800 flex items-center justify-between text-xs">
          <span className="text-neutral-400">{confidenceLabel}</span>
          <span className="font-mono text-neutral-300 tabular-nums">
            margen ±{(distance * 100).toFixed(1)} pp
          </span>
        </div>
      </div>
    </div>
  )
}
