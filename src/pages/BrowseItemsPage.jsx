import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PlusCircle } from 'lucide-react'
import { useCampusData } from '../context/CampusDataContext'
import { DEFAULT_FILTERS, filterAndSortItems } from '../utils/itemFilters'
import FilterBar from '../components/common/FilterBar'
import ItemCard from '../components/common/ItemCard'
import EmptyState from '../components/common/EmptyState'

export default function BrowseItemsPage() {
  const { items } = useCampusData()
  const [searchParams, setSearchParams] = useSearchParams()

  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    query: searchParams.get('q') || '',
    type: searchParams.get('type') || 'all',
    category: searchParams.get('category') || 'all',
    location: searchParams.get('location') || 'all',
    status: searchParams.get('status') || 'all',
  }))

  useEffect(() => {
    const next = {}
    if (filters.query.trim()) next.q = filters.query.trim()
    if (filters.type !== 'all') next.type = filters.type
    if (filters.category !== 'all') next.category = filters.category
    if (filters.location !== 'all') next.location = filters.location
    if (filters.status !== 'all') next.status = filters.status
    setSearchParams(next, { replace: true })
  }, [filters, setSearchParams])

  const filteredItems = filterAndSortItems(items, filters)

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Browse Lost &amp; Found Items</h1>
          <p className="mt-1 text-sm text-slate-500">
            Filter campus reports by keyword, category, building location, or current status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/report-lost"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            <PlusCircle className="h-4 w-4 text-rose-600" />
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-2 text-sm font-semibold text-white hover:bg-navy-900"
          >
            <PlusCircle className="h-4 w-4" />
            Report Found
          </Link>
        </div>
      </div>

      <FilterBar
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        totalResults={filteredItems.length}
      />

      {filteredItems.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No matching campus items"
          description="Try clearing one or more filters, or submit a new report if your item is not listed."
          action={
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
            >
              Reset All Filters
            </button>
          }
        />
      )}
    </div>
  )
}
