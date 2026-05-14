interface Props {
  value: number
  onChange: (v: number) => void
  disabled?: boolean
}

const PRESETS = [
  { value: 0.15, label: 'Cribado' },
  { value: 0.5, label: 'Estándar' },
  { value: 0.8, label: 'Alta confianza' },
]

export function ThresholdSlider({ value, onChange, disabled }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <label className="text-sm font-medium text-neutral-300">
          Umbral de decisión
        </label>
        <span className="text-2xl font-mono text-cyan-400 tabular-nums">
          {value.toFixed(2)}
        </span>
      </div>

      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        disabled={disabled}
        className="w-full accent-cyan-500"
      />

      <div className="flex gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.value}
            onClick={() => onChange(p.value)}
            disabled={disabled}
            className={`
              flex-1 px-3 py-1.5 rounded-md text-xs font-medium
              transition-colors
              ${Math.abs(value - p.value) < 0.001
                ? 'bg-cyan-600 text-white'
                : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            {p.label} ({p.value})
          </button>
        ))}
      </div>

      <p className="text-xs text-neutral-500 leading-relaxed">
        Umbrales bajos priorizan la sensibilidad (menos falsos negativos,
        más alarmas a revisar). Umbrales altos priorizan la especificidad
        (alertas más fiables, riesgo de no detectar casos sutiles).
      </p>
    </div>
  )
}
