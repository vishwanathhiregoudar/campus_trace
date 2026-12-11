import { useRef, useState } from 'react'
import { ImagePlus, Trash2, Upload } from 'lucide-react'
import { resizeImageToDataUrl } from '../../utils/imageHelpers'

export default function ImageUploader({ value, onChange, label = 'Item Photograph' }) {
  const inputRef = useRef(null)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [processing, setProcessing] = useState(false)

  async function handleFile(file) {
    if (!file) return
    setError('')
    setProcessing(true)
    try {
      const dataUrl = await resizeImageToDataUrl(file)
      onChange(dataUrl)
    } catch (err) {
      setError(err.message || 'Could not process image.')
    } finally {
      setProcessing(false)
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    handleFile(file)
  }

  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-navy-900">
        {label} <span className="font-normal text-slate-400">(Optional, recommended)</span>
      </label>

      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={value}
            alt="Uploaded item preview"
            className="h-56 w-full object-contain bg-white p-2"
          />
          <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5">
            <span className="text-xs font-medium text-slate-600">Photo attached and ready</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  if (inputRef.current) inputRef.current.value = ''
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            isDragging
              ? 'border-navy-600 bg-navy-50'
              : 'border-slate-300 bg-slate-50/70 hover:border-navy-400 hover:bg-navy-50/40'
          }`}
        >
          <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-navy-100 text-navy-700">
            <ImagePlus className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-navy-900">
            {processing ? 'Processing image...' : 'Click to upload or drag & drop a photo'}
          </p>
          <p className="mt-1 text-xs text-slate-500">PNG, JPG, or WEBP up to 8 MB</p>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}
