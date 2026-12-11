import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Calendar,
  Check,
  Clock,
  FileCheck2,
  HelpCircle,
  Mail,
  MapPin,
  Maximize2,
  Tag,
  Trash2,
  User,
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
  ItemStatusBadge,
  TypeBadge,
} from '../components/common/StatusBadge'
import ConfirmModal from '../components/common/ConfirmModal'
import EmptyState from '../components/common/EmptyState'

export default function ItemDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser, isAdmin } = useAuth()
  const {
    items,
    claims,
    submitClaim,
    reviewClaim,
    withdrawClaim,
    updateItemStatus,
    deleteItem,
  } = useCampusData()

  const item = items.find((i) => i.id === id)
  const itemClaims = claims
    .filter((c) => c.itemId === id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const [showClaimForm, setShowClaimForm] = useState(false)
  const [proofDescription, setProofDescription] = useState('')
  const [identifyingMark, setIdentifyingMark] = useState('')
  const [claimantPhone, setClaimantPhone] = useState(currentUser?.phone || '')
  const [claimError, setClaimError] = useState('')
  const [claimSuccess, setClaimSuccess] = useState('')

  const [reviewNotes, setReviewNotes] = useState({})
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [lightboxOpen, setLightboxOpen] = useState(false)

  if (!item) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          title="Item report not found"
          description="This item may have been removed or the link is invalid."
          action={
            <Link
              to="/items"
              className="rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
            >
              Browse All Items
            </Link>
          }
        />
      </div>
    )
  }

  const isOwner = currentUser?.id === item.reporterId
  const canManageItem = isOwner || isAdmin
  const isResolved =
    item.status === ITEM_STATUSES.RETURNED || item.status === ITEM_STATUSES.ARCHIVED
  const myClaimsOnItem = itemClaims.filter((c) => c.claimantId === currentUser?.id)
  const hasPendingClaim = myClaimsOnItem.some((c) => c.status === CLAIM_STATUSES.PENDING)

  function handleClaimSubmit(e) {
    e.preventDefault()
    setClaimError('')
    setClaimSuccess('')

    if (proofDescription.trim().length < 15) {
      setClaimError('Please provide at least 15 characters describing proof of ownership or recovery details.')
      return
    }

    const res = submitClaim(
      {
        itemId: item.id,
        proofDescription,
        identifyingMark,
        claimantPhone,
      },
      currentUser
    )

    if (!res.ok) {
      setClaimError(res.error)
      return
    }

    setProofDescription('')
    setIdentifyingMark('')
    setShowClaimForm(false)
    setClaimSuccess('Your claim has been submitted and is now pending review.')
  }

  function handleReview(claimId, decision) {
    reviewClaim(claimId, decision, reviewNotes[claimId] || '')
    setReviewNotes((prev) => ({ ...prev, [claimId]: '' }))
  }

  function handleDelete() {
    deleteItem(item.id)
    setConfirmDeleteOpen(false)
    navigate('/items', { replace: true })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/items"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Items
        </Link>

        {canManageItem && (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="status-change" className="text-xs font-medium text-slate-500">
              Status:
            </label>
            <select
              id="status-change"
              value={item.status}
              onChange={(e) => updateItemStatus(item.id, e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-600 focus:outline-none"
            >
              {Object.values(ITEM_STATUSES).map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Report
            </button>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="relative flex items-center justify-center border-b border-slate-200 bg-slate-100 lg:col-span-5 lg:border-r lg:border-b-0">
            <img
              src={item.imageUrl}
              alt={item.title}
              className="max-h-96 w-full object-contain p-4"
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg bg-navy-900/80 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-navy-900"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              Zoom
            </button>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <TypeBadge type={item.type} />
                <ItemStatusBadge status={item.status} />
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  <Tag className="h-3 w-3" />
                  {item.category}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-bold text-navy-900">{item.title}</h1>

              <p className="mt-3 text-sm leading-relaxed text-slate-700">{item.description}</p>

              {item.verificationHint && (
                <div className="mt-4 rounded-xl border border-navy-200 bg-navy-50/70 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy-800">
                    <HelpCircle className="h-4 w-4" />
                    Ownership Verification Prompt
                  </p>
                  <p className="mt-1 text-sm text-navy-900">{item.verificationHint}</p>
                </div>
              )}

              <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      {item.type === ITEM_TYPES.LOST ? 'Location Last Seen' : 'Location Found'}
                    </dt>
                    <dd className="font-semibold text-navy-900">{item.location}</dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">
                      {item.type === ITEM_TYPES.LOST ? 'Date Lost' : 'Date Found'}
                    </dt>
                    <dd className="font-semibold text-navy-900">{formatDate(item.dateOccurred)}</dd>
                  </div>
                </div>

                {item.dropOffLocation && (
                  <div className="flex items-start gap-2.5 sm:col-span-2">
                    <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />
                    <div>
                      <dt className="text-xs font-medium text-slate-500">
                        Current Storage / Handoff Point
                      </dt>
                      <dd className="font-semibold text-navy-900">{item.dropOffLocation}</dd>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Reported By</dt>
                    <dd className="font-medium text-slate-900">
                      {item.reporterName}{' '}
                      {isOwner && <span className="text-xs text-navy-600">(You)</span>}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-navy-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Report Logged</dt>
                    <dd className="font-medium text-slate-900">{formatDateTime(item.createdAt)}</dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              {claimSuccess && (
                <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                  {claimSuccess}
                </div>
              )}

              {!isOwner && !isResolved && !hasPendingClaim && !showClaimForm && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    {item.type === ITEM_TYPES.FOUND
                      ? 'Believe this item belongs to you? Submit a claim with proof.'
                      : 'Did you find this item? Submit a recovery notice.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowClaimForm(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
                  >
                    <FileCheck2 className="h-4 w-4" />
                    {item.type === ITEM_TYPES.FOUND ? 'Submit Ownership Claim' : 'I Found This Item'}
                  </button>
                </div>
              )}

              {isResolved && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  This report is marked as <span className="font-semibold">{item.status}</span> and is
                  no longer accepting new claims.
                </div>
              )}

              {isOwner && !isResolved && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy-100 bg-navy-50/50 px-4 py-3 text-sm text-navy-900">
                  <span>You submitted this report.</span>
                  <button
                    type="button"
                    onClick={() => updateItemStatus(item.id, ITEM_STATUSES.RETURNED)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark as Returned
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showClaimForm && !isOwner && !isResolved && (
        <section className="rounded-2xl border border-navy-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                {item.type === ITEM_TYPES.FOUND
                  ? 'Submit Ownership Claim'
                  : 'Submit Found / Recovery Notice'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Campus staff and the reporter will review your verification details.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowClaimForm(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {claimError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {claimError}
            </div>
          )}

          <form onSubmit={handleClaimSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="proofDescription" className="mb-1.5 block text-sm font-medium text-navy-900">
                {item.type === ITEM_TYPES.FOUND
                  ? 'Proof of Ownership / Verification Details'
                  : 'Where & When Found / Handoff Details'}{' '}
                <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="proofDescription"
                rows={4}
                required
                value={proofDescription}
                onChange={(e) => setProofDescription(e.target.value)}
                placeholder={
                  item.type === ITEM_TYPES.FOUND
                    ? 'Describe specific contents, stickers, serial numbers, wallpaper, or answer the verification question above...'
                    : 'Let the owner know where you found the item and where it can be picked up...'
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="identifyingMark"
                  className="mb-1.5 block text-sm font-medium text-navy-900"
                >
                  Unique Identifier / Serial / Tag
                </label>
                <input
                  id="identifyingMark"
                  type="text"
                  value={identifyingMark}
                  onChange={(e) => setIdentifyingMark(e.target.value)}
                  placeholder="e.g. Initials on charger, serial ending 49B"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="claimantPhone" className="mb-1.5 block text-sm font-medium text-navy-900">
                  Contact Phone Number
                </label>
                <input
                  id="claimantPhone"
                  type="tel"
                  value={claimantPhone}
                  onChange={(e) => setClaimantPhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowClaimForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-navy-800 px-5 py-2 text-sm font-semibold text-white hover:bg-navy-900"
              >
                Submit Claim
              </button>
            </div>
          </form>
        </section>
      )}

      {!canManageItem && myClaimsOnItem.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-navy-900">Your Claim History on This Item</h2>
          <div className="mt-4 space-y-3">
            {myClaimsOnItem.map((claim) => (
              <div
                key={claim.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ClaimStatusBadge status={claim.status} />
                    <span className="text-xs text-slate-500">
                      Submitted {formatDateTime(claim.createdAt)}
                    </span>
                  </div>
                  {claim.status === CLAIM_STATUSES.PENDING && (
                    <button
                      type="button"
                      onClick={() => withdrawClaim(claim.id)}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Withdraw Claim
                    </button>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-700">{claim.proofDescription}</p>
                {claim.adminNote && (
                  <p className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-navy-900">
                    <span className="font-semibold">Resolution Note:</span> {claim.adminNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {canManageItem && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-navy-900">
                Claims Submitted ({itemClaims.length})
              </h2>
              <p className="text-sm text-slate-500">
                Review ownership proof and approve or reject claims for this item.
              </p>
            </div>
          </div>

          {itemClaims.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              No claims have been submitted for this item yet.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {itemClaims.map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy-900">{claim.claimantName}</span>
                        <span className="text-xs text-slate-500">({claim.claimantStudentId})</span>
                        <ClaimStatusBadge status={claim.status} />
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" />
                          {claim.claimantEmail}
                        </span>
                        {claim.claimantPhone && <span>• {claim.claimantPhone}</span>}
                        <span>• {formatDateTime(claim.createdAt)}</span>
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-slate-700">{claim.proofDescription}</p>
                  {claim.identifyingMark && (
                    <p className="mt-1.5 text-xs font-medium text-navy-800">
                      Identifying Mark: {claim.identifyingMark}
                    </p>
                  )}

                  {claim.adminNote && (
                    <p className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                      <span className="font-semibold text-navy-900">Review Note:</span>{' '}
                      {claim.adminNote}
                    </p>
                  )}

                  {claim.status === CLAIM_STATUSES.PENDING && (
                    <div className="mt-4 space-y-2.5 border-t border-slate-200 pt-3">
                      <input
                        type="text"
                        value={reviewNotes[claim.id] || ''}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))
                        }
                        placeholder="Optional pickup instructions or rejection reason..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-600 focus:outline-none"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleReview(claim.id, CLAIM_STATUSES.APPROVED)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve &amp; Mark Returned
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(claim.id, CLAIM_STATUSES.REJECTED)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject Claim
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/85 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close image preview"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={item.imageUrl}
            alt={item.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-xl bg-white object-contain p-2 shadow-2xl"
          />
        </div>
      )}

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Delete Item Report"
        message="Are you sure you want to permanently delete this item report and any associated claims? This action cannot be undone."
        confirmLabel="Delete Report"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  )
}
