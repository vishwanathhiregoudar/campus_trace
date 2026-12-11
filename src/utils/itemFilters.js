export const DEFAULT_FILTERS = {
  query: '',
  type: 'all',
  category: 'all',
  location: 'all',
  status: 'all',
  sort: 'newest',
}

export function filterAndSortItems(items, filters) {
  const q = (filters.query || '').trim().toLowerCase()

  const filtered = items.filter((item) => {
    if (filters.type && filters.type !== 'all' && item.type !== filters.type) {
      return false
    }
    if (filters.category && filters.category !== 'all' && item.category !== filters.category) {
      return false
    }
    if (filters.location && filters.location !== 'all' && item.location !== filters.location) {
      return false
    }
    if (filters.status && filters.status !== 'all' && item.status !== filters.status) {
      return false
    }
    if (q) {
      const searchable = `${item.title} ${item.description} ${item.category} ${item.location} ${item.reporterName}`.toLowerCase()
      if (!searchable.includes(q)) return false
    }
    return true
  })

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'oldest') {
      return new Date(a.createdAt) - new Date(b.createdAt)
    }
    if (filters.sort === 'title') {
      return a.title.localeCompare(b.title)
    }
    return new Date(b.createdAt) - new Date(a.createdAt)
  })
}
