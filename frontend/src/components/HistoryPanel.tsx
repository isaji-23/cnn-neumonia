import type { PredictionResponse } from '../lib/api'

export interface HistoryEntry {
  id: string
  file: File
  originalUrl: string
  gradcamUrl: string | null
  result: PredictionResponse
  timestamp: number
}

interface Props {
  entries: HistoryEntry[]
  activeId: string | null
  onSelect: (entry: HistoryEntry) => void
  onClear: () => void
}

export function HistoryPanel({ entries, activeId, onSelect, onClear }: Props) {
  if (entries.length === 0) {
    return (
      <p className="text-xs text-neutral-500 italic">
        Aún no hay análisis previos en esta sesión.
      </p>
    )
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {entries.map((e) => {
          const isPneumonia = e.result.prediction === 'PNEUMONIA'
          const active = e.id === activeId
          return (
            <li key={e.id}>
              <button
                onClick={() => onSelect(e)}
                className={`
                  w-full flex items-center gap-3 p-2 rounded-lg border text-left
                  transition-colors
                  ${active
                    ? 'border-cyan-600/60 bg-cyan-950/30'
                    : 'border-neutral-800 bg-neutral-900/40 hover:bg-neutral-900/80'}
                `}
              >
                <img
                  src={e.originalUrl}
                  alt=""
                  className="w-12 h-12 rounded object-cover bg-black shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-neutral-300 truncate">
                    {e.file.name}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span
                      className={`
                        text-[10px] uppercase font-semibold tracking-wider
                        ${isPneumonia ? 'text-red-400' : 'text-amber-300'}
                      `}
                    >
                      {e.result.prediction}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-500 tabular-nums">
                      {(e.result.probability * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              </button>
            </li>
          )
        })}
      </ul>
      <button
        onClick={onClear}
        className="text-xs text-neutral-500 hover:text-neutral-300 transition-colors"
      >
        Limpiar historial
      </button>
    </div>
  )
}
