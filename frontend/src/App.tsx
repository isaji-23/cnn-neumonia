import { useEffect, useState } from 'react'
import { checkHealth, getGradcam, predictImage } from './lib/api'
import type { PredictionResponse } from './lib/api'
import { ImageComparison } from './components/ImageComparison'
import { ImageUploader } from './components/ImageUploader'
import { ResultPanel } from './components/ResultPanel'
import { ThresholdSlider } from './components/ThresholdSlider'
import { HistoryPanel } from './components/HistoryPanel'
import type { HistoryEntry } from './components/HistoryPanel'

const HISTORY_LIMIT = 10

function App() {
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [originalUrl, setOriginalUrl] = useState<string | null>(null)
  const [gradcamUrl, setGradcamUrl] = useState<string | null>(null)
  const [threshold, setThreshold] = useState(0.5)
  const [result, setResult] = useState<PredictionResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingGradcam, setLoadingGradcam] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [disclaimerVisible, setDisclaimerVisible] = useState(true)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  useEffect(() => {
    checkHealth().then(setApiHealthy)
  }, [])

  useEffect(() => {
    setResult((prev) => {
      if (!prev) return prev
      const updated: PredictionResponse = {
        ...prev,
        threshold,
        prediction: prev.probability >= threshold ? 'PNEUMONIA' : 'NORMAL',
      }
      setHistory((h) =>
        h.map((e) => (e.id === activeId ? { ...e, result: updated } : e))
      )
      return updated
    })
  }, [threshold, activeId])

  const handleFileSelected = async (selected: File) => {
    setError(null)

    const id = `${selected.name}-${selected.size}-${selected.lastModified}-${Date.now()}`
    const url = URL.createObjectURL(selected)

    setFile(selected)
    setActiveId(id)
    setOriginalUrl(url)
    setResult(null)
    setGradcamUrl(null)

    setLoading(true)
    setLoadingGradcam(true)
    try {
      const pred = await predictImage(selected, threshold)
      setResult(pred)
      setLoading(false)

      const blob = await getGradcam(selected)
      const gradUrl = URL.createObjectURL(blob)
      setGradcamUrl(gradUrl)

      setHistory((prev) => {
        const entry: HistoryEntry = {
          id,
          file: selected,
          originalUrl: url,
          gradcamUrl: gradUrl,
          result: pred,
          timestamp: Date.now(),
        }
        return [entry, ...prev].slice(0, HISTORY_LIMIT)
      })
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
      setLoadingGradcam(false)
    }
  }

  const handleHistorySelect = (entry: HistoryEntry) => {
    if (entry.id === activeId) return
    setError(null)
    setActiveId(entry.id)
    setFile(entry.file)
    setOriginalUrl(entry.originalUrl)
    setGradcamUrl(entry.gradcamUrl)
    setResult(entry.result)
    setLoadingGradcam(false)
    setLoading(false)
  }

  const handleHistoryClear = () => {
    history.forEach((e) => {
      if (e.id === activeId) return
      URL.revokeObjectURL(e.originalUrl)
      if (e.gradcamUrl) URL.revokeObjectURL(e.gradcamUrl)
    })
    setHistory((prev) => prev.filter((e) => e.id === activeId))
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-80 lg:shrink-0 lg:h-screen lg:sticky lg:top-0 lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-neutral-800 bg-neutral-950/60 backdrop-blur">
        <div className="p-5 space-y-6">
          <div>
            <h1 className="text-base font-bold text-neutral-100 leading-tight">
              Detección de Neumonía
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">
              Radiografías de tórax · CNN
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span
                className={`
                  inline-block w-2 h-2 rounded-full
                  ${apiHealthy === true
                    ? 'bg-emerald-500'
                    : apiHealthy === false
                      ? 'bg-red-500'
                      : 'bg-neutral-600 animate-pulse'}
                `}
              />
              <span className="text-[11px] text-neutral-400">
                {apiHealthy === true
                  ? 'API conectada'
                  : apiHealthy === false
                    ? 'API no disponible'
                    : 'Comprobando...'}
              </span>
            </div>
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              Radiografía
            </h2>
            <ImageUploader
              onFileSelected={handleFileSelected}
              disabled={loading}
            />
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              Umbral de decisión
            </h2>
            <ThresholdSlider
              value={threshold}
              onChange={setThreshold}
              disabled={loading}
            />
          </div>

          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 mb-2">
              Historial
            </h2>
            <HistoryPanel
              entries={history}
              activeId={activeId}
              onSelect={handleHistorySelect}
              onClear={handleHistoryClear}
            />
          </div>

          <p className="text-[10px] text-neutral-600 leading-relaxed pt-4 border-t border-neutral-800">
            Herramienta académica. No constituye dispositivo médico ni sustituye
            el juicio profesional. Modelo entrenado sobre Chest X-Ray Images
            (Pneumonia).
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 min-h-0 p-4 lg:p-6 lg:h-screen flex flex-col gap-4 overflow-hidden">
        {disclaimerVisible && (
          <div className="shrink-0 rounded-xl border border-amber-900/60 bg-amber-950/30 p-3 relative">
            <button
              onClick={() => setDisclaimerVisible(false)}
              className="absolute top-2 right-2 text-amber-400 hover:text-amber-200 transition-colors cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
            <p className="text-xs text-amber-200 leading-relaxed pr-6">
              <strong className="font-semibold">Aviso clínico:</strong>{' '}
              Las predicciones son orientativas. No deben sustituir el juicio
              diagnóstico de un profesional sanitario cualificado.
            </p>
          </div>
        )}

        {error && (
          <div className="shrink-0 rounded-xl border border-red-900/60 bg-red-950/30 p-4">
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {!file && !error && (
          <div className="flex-1 min-h-0 flex items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900/30">
            <p className="text-neutral-500">
              Cargue una radiografía desde la barra lateral para iniciar el
              análisis.
            </p>
          </div>
        )}

        {file && result && (
          <>
            <div className="shrink-0">
              <ResultPanel result={result} />
            </div>
            {originalUrl && (
              <div className="flex-1 min-h-0">
                <ImageComparison
                  originalUrl={originalUrl}
                  gradcamUrl={gradcamUrl}
                  loadingGradcam={loadingGradcam}
                />
              </div>
            )}
          </>
        )}

        {file && loading && !result && (
          <div className="flex-1 min-h-0 flex items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900/30">
            <p className="text-neutral-400">Analizando radiografía...</p>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
