import { RotateCcw, Search } from 'lucide-react'
import { CAMPUS_LOCATIONS, CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from '../../data/constants'

export default function FilterBar({
  filters,
  onChange,
  onReset,
  totalResults,
  showSort = true,
}) {
  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.type !== 'all' ||
    filters.category !== 'all' ||
    filters.location !== 'all' ||
    filters.status !== 'all'

  function updateField(field, value) {
    onChange({ ...filters, [field]: value })
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => updateField('query', e.target.value)}
            placeholder="Search by item name, brand, keyword..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by report type"
            value={filters.type}
            onChange={(e) => updateField('type', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value={ITEM_TYPES.LOST}>Lost Only</option>
            <option value={ITEM_TYPES.FOUND}>Found Only</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by category"
            value={filters.category}
            onChange={(e) => updateField('category', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by campus location"
            value={filters.location}
            onChange={(e) => updateField('location', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
          >
            <option value="all">All Locations</option>
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateField('status', e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            {Object.values(ITEM_STATUSES).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <span className="text-xs font-medium text-slate-500">
          Showing <span className="font-semibold text-navy-900">{totalResults}</span>{' '}
          {totalResults === 1 ? 'item' : 'items'}
        </span>

        <div className="flex items-center gap-3">
          {showSort && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="sort-select" className="text-xs text-slate-500">
                Sort:
              </label>
              <select
                id="sort-select"
                value={filters.sort || 'newest'}
                onChange={(e) => updateField('sort', e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 focus:border-navy-600 focus:outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" />
              Clear filters
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
