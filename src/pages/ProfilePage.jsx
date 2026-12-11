import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  Check,
  ClipboardList,
  Edit3,
  ExternalLink,
  FileCheck2,
  Inbox,
  Mail,
  Phone,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCampusData } from '../context/CampusDataContext'
import {
  CLAIM_STATUSES,
  ITEM_STATUSES,
  formatDate,
  formatDateTime,
} from '../data/constants'
import {
  ClaimStatusBadge,
  ItemStatusBadge,
  TypeBadge,
} from '../components/common/StatusBadge'
import EmptyState from '../components/common/EmptyState'
import ConfirmModal from '../components/common/ConfirmModal'

export default function ProfilePage() {
  const { currentUser, updateProfile } = useAuth()
  const {
    items,
    claims,
    updateItemStatus,
    deleteItem,
    withdrawClaim,
    reviewClaim,
  } = useCampusData()

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get('tab') || 'reports'

  const [editing, setEditing] = useState(false)
  const [profileForm, setProfileForm] = useState({
    name: currentUser.name,
    department: currentUser.department,
    phone: currentUser.phone || '',
  })
  const [profileSaved, setProfileSaved] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [reviewNotes, setReviewNotes] = useState({})

  const myReports = [...items]
    .filter((i) => i.reporterId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const myReportIds = new Set(myReports.map((r) => r.id))

  const myClaims = [...claims]
    .filter((c) => c.claimantId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const incomingClaims = [...claims]
    .filter((c) => myReportIds.has(c.itemId))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const itemById = Object.fromEntries(items.map((item) => [item.id, item]))

  function setTab(tab) {
    setSearchParams({ tab }, { replace: true })
  }

  function handleSaveProfile(e) {
    e.preventDefault()
    updateProfile(profileForm)
    setEditing(false)
    setProfileSaved(true)
    setTimeout(() => setProfileSaved(false), 3000)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-xl font-bold text-white">
              {currentUser.name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-navy-900">{currentUser.name}</h1>
                <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-xs font-semibold uppercase text-navy-800">
                  {currentUser.role}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-slate-600">
                {currentUser.department} • {currentUser.studentId}
              </p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-navy-600" />
                  {currentUser.email}
                </span>
                {currentUser.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-navy-600" />
                    {currentUser.phone}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-navy-600" />
                  Member since {formatDate(currentUser.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={() => {
                setProfileForm({
                  name: currentUser.name,
                  department: currentUser.department,
                  phone: currentUser.phone || '',
                })
                setEditing(true)
              }}
              className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Profile
            </button>
          )}
        </div>

        {profileSaved && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            Profile details updated successfully.
          </div>
        )}

        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3"
          >
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-xs font-medium text-navy-900">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="profile-dept" className="mb-1 block text-xs font-medium text-navy-900">
                Department / Major
              </label>
              <input
                id="profile-dept"
                type="text"
                required
                value={profileForm.department}
                onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="profile-phone" className="mb-1 block text-xs font-medium text-navy-900">
                Phone Number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-navy-600 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <TabButton
          active={activeTab === 'reports'}
          onClick={() => setTab('reports')}
          icon={ClipboardList}
          label="My Reports"
          count={myReports.length}
        />
        <TabButton
          active={activeTab === 'claims'}
          onClick={() => setTab('claims')}
          icon={FileCheck2}
          label="My Submitted Claims"
          count={myClaims.length}
        />
        <TabButton
          active={activeTab === 'incoming'}
          onClick={() => setTab('incoming')}
          icon={Inbox}
          label="Claims on My Reports"
          count={incomingClaims.length}
        />
      </div>

      {activeTab === 'reports' && (
        <section>
          {myReports.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="You have not submitted any reports yet"
              description="Report a lost item or log a found item to track its status here."
              action={
                <div className="flex gap-2">
                  <Link
                    to="/report-lost"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
                  >
                    Report Lost
                  </Link>
                  <Link
                    to="/report-found"
                    className="rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
                  >
                    Report Found
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-3">
              {myReports.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TypeBadge type={item.type} />
                        <ItemStatusBadge status={item.status} />
                      </div>
                      <Link
                        to={`/items/${item.id}`}
                        className="mt-1 block text-base font-semibold text-navy-900 hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {item.category} • {item.location} • Reported {formatDate(item.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {item.status !== ITEM_STATUSES.RETURNED && (
                      <button
                        type="button"
                        onClick={() => updateItemStatus(item.id, ITEM_STATUSES.RETURNED)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Returned
                      </button>
                    )}
                    <Link
                      to={`/items/${item.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Details
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'claims' && (
        <section>
          {myClaims.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="No claims submitted yet"
              description="When you submit an ownership claim on a found item, you can track its approval here."
              action={
                <Link
                  to="/items?type=found"
                  className="rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
                >
                  Browse Found Items
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {myClaims.map((claim) => {
                const item = itemById[claim.itemId]
                return (
                  <div
                    key={claim.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <ClaimStatusBadge status={claim.status} />
                          <span className="text-xs text-slate-500">
                            Submitted {formatDateTime(claim.createdAt)}
                          </span>
                        </div>
                        {item ? (
                          <Link
                            to={`/items/${item.id}`}
                            className="mt-1.5 inline-flex items-center gap-1.5 text-base font-semibold text-navy-900 hover:underline"
                          >
                            {item.title}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <p className="mt-1.5 text-sm font-semibold text-slate-500">
                            Item no longer available
                          </p>
                        )}
                      </div>

                      {claim.status === CLAIM_STATUSES.PENDING && (
                        <button
                          type="button"
                          onClick={() => withdrawClaim(claim.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Withdraw Claim
                        </button>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm text-slate-700">{claim.proofDescription}</p>
                    {claim.adminNote && (
                      <div className="mt-3 rounded-lg border border-navy-100 bg-navy-50/70 px-3.5 py-2.5 text-xs text-navy-900">
                        <span className="font-semibold">Resolution Note:</span> {claim.adminNote}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'incoming' && (
        <section>
          {incomingClaims.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No incoming claims"
              description="Claims submitted by other students on your reported items will appear here."
            />
          ) : (
            <div className="space-y-4">
              {incomingClaims.map((claim) => {
                const item = itemById[claim.itemId]
                return (
                  <div
                    key={claim.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <ClaimStatusBadge status={claim.status} />
                          <span className="text-sm font-semibold text-navy-900">
                            {claim.claimantName}
                          </span>
                          <span className="text-xs text-slate-500">
                            ({claim.claimantStudentId})
                          </span>
                        </div>
                        {item && (
                          <Link
                            to={`/items/${item.id}`}
                            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
                          >
                            For item: {item.title}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {formatDateTime(claim.createdAt)}
                      </span>
                    </div>

                    <p className="mt-3 text-sm text-slate-700">{claim.proofDescription}</p>
                    {claim.identifyingMark && (
                      <p className="mt-1 text-xs font-medium text-navy-800">
                        Identifying Mark: {claim.identifyingMark}
                      </p>
                    )}

                    {claim.status === CLAIM_STATUSES.PENDING && (
                      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
                        <input
                          type="text"
                          value={reviewNotes[claim.id] || ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))
                          }
                          placeholder="Add pickup instructions or rejection reason..."
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-navy-600 focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              reviewClaim(
                                claim.id,
                                CLAIM_STATUSES.APPROVED,
                                reviewNotes[claim.id] || ''
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve Claim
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
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <X className="h-3.5 w-3.5" />
                            Reject Claim
                          </button>
                        </div>
                      </div>
                    )}

                    {claim.adminNote && (
                      <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <span className="font-semibold">Note:</span> {claim.adminNote}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Item Report"
        message={`Delete "${deleteTarget?.title}"? This will also remove any claims linked to it.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (deleteTarget) deleteItem(deleteTarget.id)
          setDeleteTarget(null)
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

function TabButton({ active, onClick, icon: Icon, label, count }) {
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
        {count}
      </span>
    </button>
  )
}
