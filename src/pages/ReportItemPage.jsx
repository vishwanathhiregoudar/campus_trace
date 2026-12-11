import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, PackageCheck, SearchX } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCampusData } from '../context/CampusDataContext'
import {
  CAMPUS_LOCATIONS,
  CATEGORIES,
  DROP_OFF_LOCATIONS,
  ITEM_TYPES,
} from '../data/constants'
import ImageUploader from '../components/common/ImageUploader'

export default function ReportItemPage({ mode }) {
  const isLost = mode === ITEM_TYPES.LOST
  const { currentUser } = useAuth()
  const { addItem } = useCampusData()
  const navigate = useNavigate()

  const today = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    title: '',
    category: CATEGORIES[0],
    location: CAMPUS_LOCATIONS[0],
    dateOccurred: today,
    description: '',
    dropOffLocation: isLost ? '' : DROP_OFF_LOCATIONS[0],
    verificationHint: '',
    imageUrl: '',
  })
  const [error, setError] = useState('')

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (form.title.trim().length < 3) {
      setError('Please enter a descriptive item title (at least 3 characters).')
      return
    }
    if (form.description.trim().length < 10) {
      setError('Please provide a clear description (at least 10 characters).')
      return
    }

    const created = addItem(
      {
        ...form,
        type: mode,
      },
      currentUser
    )

    navigate(`/items/${created.id}`)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div
          className={`border-b px-6 py-5 sm:px-8 ${
            isLost ? 'border-rose-100 bg-rose-50/50' : 'border-emerald-100 bg-emerald-50/50'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                isLost ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {isLost ? <SearchX className="h-5 w-5" /> : <PackageCheck className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="text-xl font-bold text-navy-900">
                {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
              </h1>
              <p className="text-sm text-slate-600">
                {isLost
                  ? 'Provide clear details and a reference photo so campus staff and students can help locate it.'
                  : 'Log an item you found on campus so its rightful owner can verify and claim it.'}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="title" className="mb-1.5 block text-sm font-medium text-navy-900">
              Item Name / Title <span className="text-rose-600">*</span>
            </label>
            <input
              id="title"
              type="text"
              required
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder={
                isLost
                  ? 'e.g. Black Dell XPS Laptop Charger'
                  : 'e.g. Blue AirPods Case with Carabiner'
              }
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="category" className="mb-1.5 block text-sm font-medium text-navy-900">
                Category <span className="text-rose-600">*</span>
              </label>
              <select
                id="category"
                value={form.category}
                onChange={(e) => update('category', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="location" className="mb-1.5 block text-sm font-medium text-navy-900">
                {isLost ? 'Location Last Seen' : 'Location Found'}{' '}
                <span className="text-rose-600">*</span>
              </label>
              <select
                id="location"
                value={form.location}
                onChange={(e) => update('location', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dateOccurred"
                className="mb-1.5 block text-sm font-medium text-navy-900"
              >
                {isLost ? 'Date Lost' : 'Date Found'} <span className="text-rose-600">*</span>
              </label>
              <input
                id="dateOccurred"
                type="date"
                required
                max={today}
                value={form.dateOccurred}
                onChange={(e) => update('dateOccurred', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
              />
            </div>
          </div>

          {!isLost && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="dropOffLocation"
                  className="mb-1.5 block text-sm font-medium text-navy-900"
                >
                  Current Item Storage / Drop-off
                </label>
                <select
                  id="dropOffLocation"
                  value={form.dropOffLocation}
                  onChange={(e) => update('dropOffLocation', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
                >
                  {DROP_OFF_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="verificationHint"
                  className="mb-1.5 block text-sm font-medium text-navy-900"
                >
                  Ownership Verification Question{' '}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <input
                  id="verificationHint"
                  type="text"
                  value={form.verificationHint}
                  onChange={(e) => update('verificationHint', e.target.value)}
                  placeholder="e.g. Name the stickers or lock screen image"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="description" className="mb-1.5 block text-sm font-medium text-navy-900">
              Detailed Description <span className="text-rose-600">*</span>
            </label>
            <textarea
              id="description"
              rows={4}
              required
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder={
                isLost
                  ? 'Describe color, brand, size, room/floor, stickers, scratches, or any distinguishing details...'
                  : 'Describe where exactly it was found and visible characteristics (leave one secret detail out if you set a verification question)...'
              }
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
            />
          </div>

          <ImageUploader
            value={form.imageUrl}
            onChange={(url) => update('imageUrl', url)}
            label={isLost ? 'Reference Photograph' : 'Photograph of Found Item'}
          />

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/items"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isLost ? 'Submit Lost Report' : 'Submit Found Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
