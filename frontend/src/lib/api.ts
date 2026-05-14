const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

export interface PredictionResponse {
  probability: number
  prediction: 'NORMAL' | 'PNEUMONIA'
  threshold: number
  class_names: string[]
}

export async function predictImage(
  file: File,
  threshold: number
): Promise<PredictionResponse> {
  const formData = new FormData()
  formData.append('file', file)

  const url = `${API_BASE}/predict?threshold=${threshold}`
  const res = await fetch(url, { method: 'POST', body: formData })

  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`Error ${res.status}: ${detail}`)
  }
  return res.json()
}

export async function getGradcam(file: File): Promise<Blob> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_BASE}/gradcam`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const detail = await res.text()
    throw new Error(`Error ${res.status}: ${detail}`)
  }
  return res.blob()
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/`)
    if (!res.ok) return false
    const data = await res.json()
    return data.status === 'ok' && data.model_loaded === true
  } catch {
    return false
  }
}
