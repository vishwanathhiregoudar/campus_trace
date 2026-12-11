import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  PlusCircle,
  Search,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCampusData } from '../context/CampusDataContext'
import { ITEM_STATUSES, ITEM_TYPES } from '../data/constants'
import ItemCard from '../components/common/ItemCard'
import EmptyState from '../components/common/EmptyState'

export default function DashboardPage() {
  const { currentUser } = useAuth()
  const { items, claims } = useCampusData()
  const navigate = useNavigate()
  const [quickSearch, setQuickSearch] = useState('')

  const activeLost = items.filter(
    (i) => i.type === ITEM_TYPES.LOST && i.status !== ITEM_STATUSES.RETURNED && i.status !== ITEM_STATUSES.ARCHIVED
  )
  const activeFound = items.filter(
    (i) => i.type === ITEM_TYPES.FOUND && i.status !== ITEM_STATUSES.RETURNED && i.status !== ITEM_STATUSES.ARCHIVED
  )
  const myReports = items.filter((i) => i.reporterId === currentUser.id)
  const myClaims = claims.filter((c) => c.claimantId === currentUser.id)
  const returnedCount = items.filter((i) => i.status === ITEM_STATUSES.RETURNED).length

  const sortedRecentLost = [...items]
    .filter((i) => i.type === ITEM_TYPES.LOST)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3)

  const sortedRecentFound = [...items]
    .filter((i) => i.type === ITEM_TYPES.FOUND)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3)

  function handleQuickSearch(e) {
    e.preventDefault()
    const q = quickSearch.trim()
    navigate(q ? `/items?q=${encodeURIComponent(q)}` : '/items')
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-navy-900 px-6 py-7 text-white shadow-sm sm:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-navy-100">
              {currentUser.department} • {currentUser.studentId}
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome back, {currentUser.name}
            </h1>
            <p className="mt-1.5 text-sm text-navy-100 sm:text-base">
              Search recent campus reports, log a lost or found item, or track your active claims.
            </p>

            <form onSubmit={handleQuickSearch} className="mt-5 flex max-w-lg gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search lost or found items (e.g. MacBook, keys, library)..."
                  className="w-full rounded-lg bg-white py-2.5 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-white/40 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-navy-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-500"
              >
                Search
              </button>
            </form>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <Link
              to="/report-lost"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-navy-50"
            >
              <PlusCircle className="h-4 w-4 text-rose-600" />
              Report Lost Item
            </Link>
            <Link
              to="/report-found"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-navy-600 bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
            >
              <PackageCheck className="h-4 w-4 text-emerald-400" />
              Report Found Item
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Lost Reports"
          value={activeLost.length}
          icon={AlertCircle}
          iconClass="bg-rose-50 text-rose-600"
          to="/items?type=lost"
        />
        <StatCard
          label="Found Items Ready"
          value={activeFound.length}
          icon={PackageCheck}
          iconClass="bg-emerald-50 text-emerald-600"
          to="/items?type=found"
        />
        <StatCard
          label="My Submitted Reports"
          value={myReports.length}
          icon={ClipboardList}
          iconClass="bg-navy-50 text-navy-700"
          to="/profile"
        />
        <StatCard
          label="Items Returned Campus-Wide"
          value={returnedCount}
          sublabel={`${myClaims.length} my ${myClaims.length === 1 ? 'claim' : 'claims'}`}
          icon={CheckCircle2}
          iconClass="bg-amber-50 text-amber-600"
          to="/profile?tab=claims"
        />
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Recent Found Items</h2>
            <p className="text-sm text-slate-500">
              Items turned in or reported found across campus.
            </p>
          </div>
          <Link
            to="/items?type=found"
            className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-navy-900"
          >
            View all found
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {sortedRecentFound.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedRecentFound.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No found items reported yet"
            description="When someone turns in a found item, it will appear here."
          />
        )}
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-navy-900">Recent Lost Items</h2>
            <p className="text-sm text-slate-500">
              Help fellow students recover misplaced belongings.
            </p>
          </div>
          <Link
            to="/items?type=lost"
            className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:text-navy-900"
          >
            View all lost
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {sortedRecentLost.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {sortedRecentLost.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No lost items reported"
            description="Great news — there are currently no lost item reports."
          />
        )}
      </section>
    </div>
  )
}

function StatCard({ label, value, sublabel, icon: Icon, iconClass, to }) {
  return (
    <Link
      to={to}
      className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
    >
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold text-navy-900">{value}</p>
        {sublabel && <p className="mt-0.5 text-xs text-slate-400">{sublabel}</p>}
      </div>
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>
        <Icon className="h-5 w-5" />
      </div>
    </Link>
  )
}
