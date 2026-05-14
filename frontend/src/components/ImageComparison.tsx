import { useCallback, useRef, useState } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import type { ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'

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

export function ImageComparison({ originalUrl, gradcamUrl, loadingGradcam }: Props) {
  const [mode, setMode] = useState<ViewMode>('side')
  const [opacity, setOpacity] = useState(0.55)

  const leftRef = useRef<ReactZoomPanPinchRef | null>(null)
  const rightRef = useRef<ReactZoomPanPinchRef | null>(null)
  const syncing = useRef(false)

  const sync = useCallback(
    (source: 'left' | 'right', ref: ReactZoomPanPinchRef) => {
      if (syncing.current) return
      const target = source === 'left' ? rightRef.current : leftRef.current
      if (!target) return
      const { scale, positionX, positionY } = ref.state
      syncing.current = true
      target.setTransform(positionX, positionY, scale, 0)
      requestAnimationFrame(() => {
        syncing.current = false
      })
    },
    []
  )

  return (
    <div className="space-y-4">
      <ViewToggle mode={mode} onChange={setMode} hasGradcam={!!gradcamUrl} />

      {mode === 'overlay' && (
        <OpacitySlider value={opacity} onChange={setOpacity} />
      )}

      {mode === 'side' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PaneZoom
            label="Radiografía original"
            transformRef={leftRef}
            onTransform={(r) => sync('left', r)}
          >
            <img
              src={originalUrl}
              alt="Radiografía de tórax original"
              className="w-full h-full object-contain select-none"
              draggable={false}
            />
          </PaneZoom>
          <PaneZoom
            label="Grad-CAM (zonas que influyen en la decisión)"
            transformRef={rightRef}
            onTransform={(r) => sync('right', r)}
            placeholder={
              loadingGradcam
                ? 'Generando mapa de calor...'
                : !gradcamUrl
                  ? '(sin generar)'
                  : null
            }
          >
            {gradcamUrl && (
              <div className="relative w-full h-full">
                <img
                  src={originalUrl}
                  alt="Radiografía original"
                  className="absolute inset-0 w-full h-full object-contain select-none"
                  draggable={false}
                />
                <img
                  src={gradcamUrl}
                  alt="Mapa de calor Grad-CAM superpuesto a la radiografía"
                  className="absolute inset-0 w-full h-full object-contain select-none"
                  draggable={false}
                />
              </div>
            )}
          </PaneZoom>
        </div>
      )}

      {mode === 'overlay' && (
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
      )}

      {mode === 'original' && (
        <PaneZoom label="Radiografía original">
          <img
            src={originalUrl}
            alt="Radiografía original"
            className="w-full h-full object-contain select-none"
            draggable={false}
          />
        </PaneZoom>
      )}

      {mode === 'gradcam' && (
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
      )}

      <p className="text-xs text-neutral-500 leading-relaxed">
        Rueda del ratón para acercar/alejar, arrastre para desplazar, doble clic
        para restablecer.
      </p>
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
  transformRef?: React.MutableRefObject<ReactZoomPanPinchRef | null>
  onTransform?: (ref: ReactZoomPanPinchRef) => void
}

function PaneZoom({
  label,
  children,
  placeholder,
  transformRef,
  onTransform,
}: PaneProps) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">
        {label}
      </p>
      <div className="aspect-square rounded-xl overflow-hidden border border-neutral-800 bg-black flex items-center justify-center">
        {placeholder ? (
          <span className="text-neutral-500 text-sm">{placeholder}</span>
        ) : (
          <TransformWrapper
            minScale={1}
            maxScale={12}
            smooth
            doubleClick={{ mode: 'reset', animationTime: 300 }}
            wheel={{ step: 0.015 }}
            ref={(ref) => {
              if (transformRef) transformRef.current = ref
            }}
            onTransform={(ref) => onTransform?.(ref)}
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
