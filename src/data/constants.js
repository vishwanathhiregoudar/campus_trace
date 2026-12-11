export const CATEGORIES = [
  'Electronics',
  'IDs & Cards',
  'Keys',
  'Bags & Backpacks',
  'Books & Notes',
  'Clothing & Accessories',
  'Water Bottles & Gear',
  'Other',
]

export const CAMPUS_LOCATIONS = [
  'Main Library',
  'Student Union',
  'Science Hall',
  'Engineering Building',
  'Campus Dining Hall',
  'Athletic Center',
  'North Quad',
  'Residence Halls',
  'Parking Deck B',
  'Campus Security Desk',
]

export const DROP_OFF_LOCATIONS = [
  'Keeping with me (contact to arrange)',
  'Student Union Lost & Found Desk',
  'Main Library Front Desk',
  'Campus Security Office (Hall 101)',
  'Athletic Center Reception',
]

export const ITEM_TYPES = {
  LOST: 'lost',
  FOUND: 'found',
}

export const ITEM_STATUSES = {
  OPEN: 'Open',
  CLAIM_PENDING: 'Claim Pending',
  RETURNED: 'Returned',
  ARCHIVED: 'Archived',
}

export const CLAIM_STATUSES = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
}

export const STORAGE_KEYS = {
  USERS: 'campustrace_users_v1',
  CURRENT_USER: 'campustrace_session_v1',
  ITEMS: 'campustrace_items_v1',
  CLAIMS: 'campustrace_claims_v1',
}

export function formatDate(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return isoString
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}
