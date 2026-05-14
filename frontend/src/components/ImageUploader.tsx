import { useCallback, useState } from 'react'

interface Props {
  onFileSelected: (file: File) => void
  disabled?: boolean
}

export function ImageUploader({ onFileSelected, disabled }: Props) {
  const [isDragging, setIsDragging] = useState(false)

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return
      const file = files[0]
      if (!file.type.startsWith('image/')) {
        alert('El archivo debe ser una imagen (JPEG o PNG).')
        return
      }
      onFileSelected(file)
    },
    [onFileSelected]
  )

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (!disabled) setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (disabled) return
    handleFiles(e.dataTransfer.files)
  }

  return (
    <label
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        flex flex-col items-center justify-center
        h-48 w-full rounded-xl border-2 border-dashed
        cursor-pointer transition-colors
        ${isDragging
          ? 'border-cyan-400 bg-cyan-950/30'
          : 'border-neutral-700 bg-neutral-900/50 hover:border-neutral-500'}
        ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
      `}
    >
      <input
        type="file"
        accept="image/jpeg,image/png"
        className="hidden"
        disabled={disabled}
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="text-center px-4">
        <p className="text-neutral-300 font-medium">
          Arrastre una radiografía aquí o haga clic para seleccionar
        </p>
        <p className="text-neutral-500 text-sm mt-1">
          Formatos admitidos: JPEG, PNG
        </p>
      </div>
    </label>
  )
}
