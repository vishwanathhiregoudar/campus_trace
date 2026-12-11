import { CLAIM_STATUSES, ITEM_STATUSES, ITEM_TYPES } from '../../data/constants'

const TYPE_STYLES = {
  [ITEM_TYPES.LOST]: 'bg-rose-50 text-rose-700 border-rose-200',
  [ITEM_TYPES.FOUND]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

const ITEM_STATUS_STYLES = {
  [ITEM_STATUSES.OPEN]: 'bg-navy-50 text-navy-800 border-navy-200',
  [ITEM_STATUSES.CLAIM_PENDING]: 'bg-amber-50 text-amber-800 border-amber-200',
  [ITEM_STATUSES.RETURNED]: 'bg-slate-100 text-slate-700 border-slate-300',
  [ITEM_STATUSES.ARCHIVED]: 'bg-slate-100 text-slate-500 border-slate-200',
}

const CLAIM_STATUS_STYLES = {
  [CLAIM_STATUSES.PENDING]: 'bg-amber-50 text-amber-800 border-amber-200',
  [CLAIM_STATUSES.APPROVED]: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  [CLAIM_STATUSES.REJECTED]: 'bg-rose-50 text-rose-700 border-rose-200',
}

export function TypeBadge({ type, className = '' }) {
  const label = type === ITEM_TYPES.LOST ? 'Lost' : 'Found'
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${
        TYPE_STYLES[type] || 'bg-slate-100 text-slate-700 border-slate-200'
      } ${className}`}
    >
      {label}
    </span>
  )
}

export function ItemStatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        ITEM_STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      } ${className}`}
    >
      {status}
    </span>
  )
}

export function ClaimStatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        CLAIM_STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      } ${className}`}
    >
      {status}
    </span>
  )
}
