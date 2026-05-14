import { useState } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'

interface Props {
  originalUrl: string
  gradcamUrl: string | null
  loadingGradcam: boolean
}

type ViewMode = 'side' | 'overlay' | 'original' | 'gradcam'

const MODES: { id: ViewMode; label: string }[] = [
  { id: 'side', label: 'Lado a lado' },
  { id: 'overlay', label: 'Superposición' },
  { id: 'original', label: 'Solo original' },
  { id: 'gradcam', label: 'Solo Grad-CAM' },
]

interface Transform {
  scale: number
  positionX: number
  positionY: number
}

const IDENTITY: Transform = { scale: 1, positionX: 0, positionY: 0 }

export function ImageComparison({ originalUrl, gradcamUrl, loadingGradcam }: Props) {
  const [mode, setMode] = useState<ViewMode>('side')
  const [opacity, setOpacity] = useState(0.55)
  const [transform, setTransform] = useState<Transform>(IDENTITY)

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <ViewToggle mode={mode} onChange={setMode} hasGradcam={!!gradcamUrl} />
        <p className="text-[11px] text-neutral-500">
          Rueda = zoom · arrastrar = desplazar · doble clic = reset
        </p>
      </div>

      {mode === 'overlay' && (
        <div className="shrink-0">
          <OpacitySlider value={opacity} onChange={setOpacity} />
        </div>
      )}

      {mode === 'side' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4">
          <PaneZoom
            label="Radiografía original"
            onTransform={setTransform}
          >
            <img
              src={originalUrl}
              alt="Radiografía de tórax original"
              className="w-full h-full object-contain select-none"
              draggable={false}
            />
          </PaneZoom>
          <PaneMirror
            label="Grad-CAM (zonas que influyen en la decisión)"
            transform={transform}
            placeholder={
              loadingGradcam
                ? 'Generando mapa de calor...'
                : !gradcamUrl
                  ? '(sin generar)'
                  : null
            }
          >
            <div className="relative w-full h-full">
              <img
                src={originalUrl}
                alt="Radiografía original"
                className="absolute inset-0 w-full h-full object-contain select-none"
                draggable={false}
              />
              {gradcamUrl && (
                <img
                  src={gradcamUrl}
                  alt="Mapa de calor Grad-CAM superpuesto a la radiografía"
                  className="absolute inset-0 w-full h-full object-contain select-none"
                  draggable={false}
                />
              )}
            </div>
          </PaneMirror>
        </div>
      )}

      {mode === 'overlay' && (
        <div className="flex-1 min-h-0">
        <PaneZoom
          label="Superposición Grad-CAM sobre original"
          placeholder={
            loadingGradcam
              ? 'Generando mapa de calor...'
              : !gradcamUrl
                ? '(sin generar)'
                : null
          }
        >
          <div className="relative w-full h-full">
            <img
              src={originalUrl}
              alt="Radiografía original"
              className="absolute inset-0 w-full h-full object-contain select-none"
              draggable={false}
            />
            {gradcamUrl && (
              <img
                src={gradcamUrl}
                alt="Grad-CAM"
                className="absolute inset-0 w-full h-full object-contain select-none"
                style={{ opacity }}
                draggable={false}
              />
            )}
          </div>
        </PaneZoom>
        </div>
      )}

      {mode === 'original' && (
        <div className="flex-1 min-h-0">
        <PaneZoom label="Radiografía original">
          <img
            src={originalUrl}
            alt="Radiografía original"
            className="w-full h-full object-contain select-none"
            draggable={false}
          />
        </PaneZoom>
        </div>
      )}

      {mode === 'gradcam' && (
        <div className="flex-1 min-h-0">
        <PaneZoom
          label="Grad-CAM"
          placeholder={
            loadingGradcam
              ? 'Generando mapa de calor...'
              : !gradcamUrl
                ? '(sin generar)'
                : null
          }
        >
          {gradcamUrl && (
            <img
              src={gradcamUrl}
              alt="Grad-CAM"
              className="w-full h-full object-contain select-none"
              draggable={false}
            />
          )}
        </PaneZoom>
        </div>
      )}
    </div>
  )
}

interface ViewToggleProps {
  mode: ViewMode
  onChange: (m: ViewMode) => void
  hasGradcam: boolean
}

function ViewToggle({ mode, onChange, hasGradcam }: ViewToggleProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {MODES.map((m) => {
        const needsGradcam = m.id !== 'original'
        const disabled = needsGradcam && !hasGradcam
        const active = mode === m.id
        return (
          <button
            key={m.id}
            onClick={() => onChange(m.id)}
            disabled={disabled}
            className={`
              px-3 py-1.5 rounded-md text-xs font-medium transition-colors
              ${active
                ? 'bg-cyan-600 text-white'
                : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}
              ${disabled ? 'opacity-40 cursor-not-allowed hover:bg-neutral-800' : ''}
            `}
          >
            {m.label}
          </button>
        )
      })}
    </div>
  )
}

function OpacitySlider({
  value,
  onChange,
}: {
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-xs uppercase tracking-wider text-neutral-400">
        Opacidad Grad-CAM
      </label>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="flex-1 accent-cyan-500"
      />
      <span className="text-xs font-mono text-cyan-400 tabular-nums w-10 text-right">
        {Math.round(value * 100)}%
      </span>
    </div>
  )
}

interface PaneProps {
  label: string
  children: React.ReactNode
  placeholder?: string | null
  onTransform?: (t: Transform) => void
}

function PaneZoom({ label, children, placeholder, onTransform }: PaneProps) {
  return (
    <div className="h-full flex flex-col min-h-0">
      <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2 shrink-0">
        {label}
      </p>
      <div className="flex-1 min-h-0 rounded-xl overflow-hidden border border-neutral-800 bg-black flex items-center justify-center">
        {placeholder ? (
          <span className="text-neutral-500 text-sm">{placeholder}</span>
        ) : (
          <TransformWrapper
            minScale={1}
            maxScale={12}
            smooth
            centerZoomedOut={false}
            limitToBounds
            doubleClick={{ mode: 'reset', animationTime: 300 }}
            wheel={{ step: 0.015 }}
            panning={{ velocityDisabled: true }}
            velocityAnimation={{ disabled: true }}
            onTransform={(_ref, state) => onTransform?.(state)}
          >
            <TransformComponent
              wrapperClass="!w-full !h-full"
              contentClass="!w-full !h-full"
            >
              {children}
            </TransformComponent>
          </TransformWrapper>
        )}
      </div>
    </div>
  )
}

interface PaneMirrorProps {
  label: string
  children: React.ReactNode
  placeholder?: string | null
  transform: Transform
}

function PaneMirror({ label, children, placeholder, transform }: PaneMirrorProps) {
  return (
    <div className="h-full flex flex-col min-h-0">
      <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2 shrink-0">
        {label}
      </p>
      <div className="flex-1 min-h-0 rounded-xl overflow-hidden border border-neutral-800 bg-black flex items-center justify-center relative">
        {placeholder ? (
          <span className="text-neutral-500 text-sm">{placeholder}</span>
        ) : (
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="w-full h-full"
              style={{
                transform: `translate(${transform.positionX}px, ${transform.positionY}px) scale(${transform.scale})`,
                transformOrigin: '0 0',
                willChange: 'transform',
              }}
            >
              {children}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
