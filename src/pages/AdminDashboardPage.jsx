import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCampusData } from '../context/CampusDataContext'
import {
  CLAIM_STATUSES,
  ITEM_STATUSES,
  ITEM_TYPES,
  formatDate,
  formatDateTime,
} from '../data/constants'
import {
  ClaimStatusBadge,
  TypeBadge,
} from '../components/common/StatusBadge'
import ConfirmModal from '../components/common/ConfirmModal'
import EmptyState from '../components/common/EmptyState'

export default function AdminDashboardPage() {
  const { users, resetSeedUsers } = useAuth()
  const {
    items,
    claims,
    reviewClaim,
    updateItemStatus,
    deleteItem,
    resetDemoData,
  } = useCampusData()

  const [activeTab, setActiveTab] = useState('claims')
  const [claimFilter, setClaimFilter] = useState('Pending')
  const [itemSearch, setItemSearch] = useState('')
  const [itemTypeFilter, setItemTypeFilter] = useState('all')
  const [userSearch, setUserSearch] = useState('')

  const [reviewNotes, setReviewNotes] = useState({})
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [resetModalOpen, setResetModalOpen] = useState(false)

  const itemById = Object.fromEntries(items.map((item) => [item.id, item]))

  const pendingClaims = claims.filter((c) => c.status === CLAIM_STATUSES.PENDING)
  const activeLostCount = items.filter(
    (i) => i.type === ITEM_TYPES.LOST && i.status !== ITEM_STATUSES.RETURNED && i.status !== ITEM_STATUSES.ARCHIVED
  ).length
  const activeFoundCount = items.filter(
    (i) => i.type === ITEM_TYPES.FOUND && i.status !== ITEM_STATUSES.RETURNED && i.status !== ITEM_STATUSES.ARCHIVED
  ).length
  const returnedCount = items.filter((i) => i.status === ITEM_STATUSES.RETURNED).length

  const displayedClaims = [...claims]
    .filter((c) => (claimFilter === 'all' ? true : c.status === claimFilter))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const displayedItems = [...items]
    .filter((item) => {
      if (itemTypeFilter !== 'all' && item.type !== itemTypeFilter) return false
      if (itemSearch.trim()) {
        const q = itemSearch.trim().toLowerCase()
        return (
          item.title.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.reporterName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        )
      }
      return true
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const displayedUsers = users.filter((u) => {
    if (!userSearch.trim()) return true
    const q = userSearch.trim().toLowerCase()
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.studentId.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q)
    )
  })

  function handleResetDemo() {
    resetDemoData()
    resetSeedUsers()
    setResetModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-navy-900 px-6 py-6 text-white sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Administrator Control Center
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">CampusTrace Admin Dashboard</h1>
          <p className="mt-1 text-sm text-navy-100">
            Verify ownership claims, moderate lost &amp; found listings, and view registered campus
            members.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetModalOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-navy-700 bg-navy-800 px-3.5 py-2 text-xs font-semibold text-navy-100 hover:bg-navy-700 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <AdminStat label="Pending Claims" value={pendingClaims.length} icon={ClipboardCheck} tone="amber" />
        <AdminStat label="Active Lost" value={activeLostCount} icon={AlertCircle} tone="rose" />
        <AdminStat label="Active Found" value={activeFoundCount} icon={Package} tone="emerald" />
        <AdminStat label="Returned Items" value={returnedCount} icon={CheckCircle2} tone="navy" />
        <AdminStat label="Registered Users" value={users.length} icon={Users} tone="slate" />
      </section>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <AdminTab
          active={activeTab === 'claims'}
          onClick={() => setActiveTab('claims')}
          icon={ClipboardCheck}
          label="Claims Queue"
          badge={pendingClaims.length}
        />
        <AdminTab
          active={activeTab === 'items'}
          onClick={() => setActiveTab('items')}
          icon={Package}
          label="Manage All Items"
          badge={items.length}
        />
        <AdminTab
          active={activeTab === 'users'}
          onClick={() => setActiveTab('users')}
          icon={Users}
          label="Users Directory"
          badge={users.length}
        />
      </div>

      {activeTab === 'claims' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[CLAIM_STATUSES.PENDING, CLAIM_STATUSES.APPROVED, CLAIM_STATUSES.REJECTED, 'all'].map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setClaimFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      claimFilter === st
                        ? 'bg-navy-800 text-white'
                        : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {st === 'all' ? 'All Claims' : st}
                  </button>
                )
              )}
            </div>
            <span className="text-xs font-medium text-slate-500">
              {displayedClaims.length} {displayedClaims.length === 1 ? 'claim' : 'claims'} shown
            </span>
          </div>

          {displayedClaims.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title={`No ${claimFilter === 'all' ? '' : claimFilter.toLowerCase()} claims`}
              description="Submitted ownership claims matching this filter will appear here."
            />
          ) : (
            <div className="space-y-4">
              {displayedClaims.map((claim) => {
                const item = itemById[claim.itemId]
                return (
                  <div
                    key={claim.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row">
                      <div className="flex items-start gap-4">
                        {item && (
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="hidden h-20 w-24 shrink-0 rounded-lg border border-slate-200 object-cover sm:block"
                          />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <ClaimStatusBadge status={claim.status} />
                            <span className="text-xs text-slate-500">
                              Submitted {formatDateTime(claim.createdAt)}
                            </span>
                          </div>

                          <h3 className="mt-1.5 text-base font-bold text-navy-900">
                            {item ? (
                              <Link to={`/items/${item.id}`} className="hover:underline">
                                {item.title}
                              </Link>
                            ) : (
                              'Removed Item'
                            )}
                          </h3>

                          <p className="mt-1 text-xs text-slate-600">
                            Claimant: <span className="font-semibold">{claim.claimantName}</span> (
                            {claim.claimantStudentId}) • {claim.claimantEmail}
                            {claim.claimantPhone ? ` • ${claim.claimantPhone}` : ''}
                          </p>

                          {item?.verificationHint && (
                            <p className="mt-2 rounded bg-navy-50 px-2.5 py-1 text-xs text-navy-800">
                              <span className="font-semibold">Prompt:</span> {item.verificationHint}
                            </p>
                          )}

                          <p className="mt-2.5 text-sm text-slate-700">{claim.proofDescription}</p>
                          {claim.identifyingMark && (
                            <p className="mt-1 text-xs font-medium text-navy-800">
                              Identifying Mark: {claim.identifyingMark}
                            </p>
                          )}
                        </div>
                      </div>

                      {item && (
                        <Link
                          to={`/items/${item.id}`}
                          className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          View Item
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                      )}
                    </div>

                    {claim.status === CLAIM_STATUSES.PENDING ? (
                      <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={reviewNotes[claim.id] || ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))
                          }
                          placeholder="Resolution / pickup note (e.g., Ready for pickup at Hall 101 with ID)..."
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-navy-600 focus:outline-none"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              reviewClaim(
                                claim.id,
                                CLAIM_STATUSES.APPROVED,
                                reviewNotes[claim.id] || ''
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              reviewClaim(
                                claim.id,
                                CLAIM_STATUSES.REJECTED,
                                reviewNotes[claim.id] || ''
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>
                    ) : (
                      claim.adminNote && (
                        <div className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
                          <span className="font-semibold text-navy-900">Admin Resolution:</span>{' '}
                          {claim.adminNote}
                        </div>
                      )
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'items' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Search title, location, reporter..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-navy-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={itemTypeFilter}
                onChange={(e) => setItemTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-navy-600 focus:outline-none"
              >
                <option value="all">All Types</option>
                <option value={ITEM_TYPES.LOST}>Lost Only</option>
                <option value={ITEM_TYPES.FOUND}>Found Only</option>
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Item</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Reporter</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-10 w-12 shrink-0 rounded border border-slate-200 object-cover"
                          />
                          <div>
                            <Link
                              to={`/items/${item.id}`}
                              className="font-semibold text-navy-900 hover:underline"
                            >
                              {item.title}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {item.category} • {formatDate(item.dateOccurred)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <TypeBadge type={item.type} />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{item.location}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{item.reporterName}</td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Change status for ${item.title}`}
                          value={item.status}
                          onChange={(e) => updateItemStatus(item.id, e.target.value)}
                          className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-navy-900 focus:border-navy-600 focus:outline-none"
                        >
                          {Object.values(ITEM_STATUSES).map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            to={`/items/${item.id}`}
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            View
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {displayedItems.length === 0 && (
              <p className="p-6 text-center text-sm text-slate-500">No items match your search.</p>
            )}
          </div>
        </section>
      )}

      {activeTab === 'users' && (
        <section className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search name, Student ID, department..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm focus:border-navy-600 focus:outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-center">Reports</th>
                    <th className="px-4 py-3 text-center">Claims</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedUsers.map((u) => {
                    const reportCount = items.filter((i) => i.reporterId === u.id).length
                    const claimCount = claims.filter((c) => c.claimantId === u.id).length
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-navy-900">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">{u.studentId}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{u.department}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                              u.role === 'admin'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-navy-50 text-navy-800'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-navy-900">
                          {reportCount}
                        </td>
                        <td className="px-4 py-3 text-center font-semibold text-navy-900">
                          {claimCount}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Item Report"
        message={`Permanently delete "${deleteTarget?.title}" and all claims linked to it?`}
        confirmLabel="Delete Item"
        onConfirm={() => {
          if (deleteTarget) deleteItem(deleteTarget.id)
          setDeleteTarget(null)
        }}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmModal
        isOpen={resetModalOpen}
        title="Reset Demo Dataset"
        message="Restore the original campus sample items, claims, and demo user accounts? Any custom items or registrations added in this browser will be cleared."
        confirmLabel="Reset Data"
        variant="primary"
        onConfirm={handleResetDemo}
        onCancel={() => setResetModalOpen(false)}
      />
    </div>
  )
}

function AdminStat({ label, value, icon: Icon, tone }) {
  const styles = {
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    navy: 'bg-navy-50 text-navy-700',
    slate: 'bg-slate-100 text-slate-700',
  }
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-bold text-navy-900">{value}</p>
      </div>
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${styles[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  )
}

function AdminTab({ active, onClick, icon: Icon, label, badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
        active
          ? 'bg-navy-900 text-white'
          : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-navy-900'
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
        }`}
      >
        {badge}
      </span>
    </button>
  )
}
