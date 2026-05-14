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
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Cabecera */}
        <header className="mb-8 pb-6 border-b border-neutral-800">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-neutral-100">
                Detección de Neumonía en Radiografías de Tórax
              </h1>
              <p className="text-sm text-neutral-400 mt-1">
                Sistema de apoyo al diagnóstico basado en redes neuronales
                convolucionales
              </p>
            </div>
            <div className="flex items-center gap-2">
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
              <span className="text-xs text-neutral-400">
                {apiHealthy === true
                  ? 'API conectada'
                  : apiHealthy === false
                    ? 'API no disponible'
                    : 'Comprobando...'}
              </span>
            </div>
          </div>
        </header>

        {/* Disclaimer médico */}
        {disclaimerVisible && (
          <div className="mb-8 rounded-xl border border-amber-900/60 bg-amber-950/30 p-4 relative">
            <button
              onClick={() => setDisclaimerVisible(false)}
              className="absolute top-2 right-2 text-amber-400 hover:text-amber-200 transition-colors cursor-pointer"
              aria-label="Cerrar aviso"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
            <p className="text-sm text-amber-200 leading-relaxed pr-6">
              <strong className="font-semibold">Aviso clínico:</strong>{' '}
              Esta herramienta tiene carácter exclusivamente académico y
              demostrativo. No constituye un dispositivo médico, no ha sido
              validada clínicamente y <strong>no debe utilizarse como sustituto
              del juicio diagnóstico de un profesional sanitario cualificado</strong>.
              Las predicciones del modelo son orientativas y deben interpretarse
              en el contexto clínico completo del paciente.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 space-y-6">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                1. Cargar radiografía
              </h2>
              <ImageUploader
                onFileSelected={handleFileSelected}
                disabled={loading}
              />
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                2. Ajustar umbral (opcional)
              </h2>
              <ThresholdSlider
                value={threshold}
                onChange={setThreshold}
                disabled={loading}
              />
            </div>

            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-neutral-400 mb-3">
                Historial de la sesión
              </h2>
              <HistoryPanel
                entries={history}
                activeId={activeId}
                onSelect={handleHistorySelect}
                onClear={handleHistoryClear}
              />
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {error && (
              <div className="rounded-xl border border-red-900/60 bg-red-950/30 p-4">
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {!file && !error && (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-12 text-center">
                <p className="text-neutral-500">
                  Cargue una radiografía para iniciar el análisis.
                </p>
              </div>
            )}

            {file && result && (
              <>
                <ResultPanel result={result} />
                {originalUrl && (
                  <ImageComparison
                    originalUrl={originalUrl}
                    gradcamUrl={gradcamUrl}
                    loadingGradcam={loadingGradcam}
                  />
                )}
              </>
            )}

            {file && loading && !result && (
              <div className="rounded-xl border border-neutral-800 bg-neutral-900/30 p-12 text-center">
                <p className="text-neutral-400">Analizando radiografía...</p>
              </div>
            )}
          </div>
        </div>

        <footer className="mt-12 pt-6 border-t border-neutral-800 text-xs text-neutral-500">
          <p>
            Modelo entrenado sobre el dataset Chest X-Ray Images (Pneumonia).
            Trabajo académico, máster en Inteligencia Artificial.
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
