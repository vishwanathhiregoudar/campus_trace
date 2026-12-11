import { createContext, useContext, useEffect, useState } from 'react'
import { CLAIM_STATUSES, ITEM_STATUSES, STORAGE_KEYS, generateId } from '../data/constants'
import { SEED_CLAIMS, SEED_ITEMS } from '../data/seedData'
import { createItemSvgDataUrl } from '../utils/imageHelpers'

const CampusDataContext = createContext(null)

function readStorageArray(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Fall back to seed data
  }
  localStorage.setItem(key, JSON.stringify(fallback))
  return fallback
}

export function CampusDataProvider({ children }) {
  const [items, setItems] = useState(() => readStorageArray(STORAGE_KEYS.ITEMS, SEED_ITEMS))
  const [claims, setClaims] = useState(() => readStorageArray(STORAGE_KEYS.CLAIMS, SEED_CLAIMS))

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(items))
    } catch {
      // Handle storage quota gracefully if many large images are uploaded
    }
  }, [items])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CLAIMS, JSON.stringify(claims))
    } catch {
      // Handle storage quota gracefully
    }
  }, [claims])

  function addItem(formValues, user) {
    const fallbackImage = createItemSvgDataUrl({
      label: formValues.title.slice(0, 26),
      sublabel: `${formValues.category} • ${formValues.location}`,
      iconType: 'box',
    })

    const newItem = {
      id: generateId('item'),
      type: formValues.type,
      title: formValues.title.trim(),
      category: formValues.category,
      location: formValues.location,
      dateOccurred: formValues.dateOccurred,
      status: ITEM_STATUSES.OPEN,
      description: formValues.description.trim(),
      dropOffLocation: formValues.dropOffLocation || '',
      verificationHint: formValues.verificationHint?.trim() || '',
      imageUrl: formValues.imageUrl || fallbackImage,
      reporterId: user.id,
      reporterName: user.name,
      reporterEmail: user.email,
      createdAt: new Date().toISOString(),
    }

    setItems((prev) => [newItem, ...prev])
    return newItem
  }

  function updateItem(itemId, updates) {
    setItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...updates } : item))
    )
  }

  function updateItemStatus(itemId, status) {
    updateItem(itemId, { status })
  }

  function deleteItem(itemId) {
    setItems((prev) => prev.filter((item) => item.id !== itemId))
    setClaims((prev) => prev.filter((claim) => claim.itemId !== itemId))
  }

  function submitClaim({ itemId, proofDescription, identifyingMark, claimantPhone }, user) {
    const targetItem = items.find((i) => i.id === itemId)
    if (!targetItem) {
      return { ok: false, error: 'Item not found.' }
    }

    const alreadyPending = claims.some(
      (c) =>
        c.itemId === itemId &&
        c.claimantId === user.id &&
        c.status === CLAIM_STATUSES.PENDING
    )
    if (alreadyPending) {
      return { ok: false, error: 'You already have a pending claim on this item.' }
    }

    const newClaim = {
      id: generateId('claim'),
      itemId,
      claimantId: user.id,
      claimantName: user.name,
      claimantStudentId: user.studentId,
      claimantEmail: user.email,
      claimantPhone: claimantPhone?.trim() || user.phone || '',
      proofDescription: proofDescription.trim(),
      identifyingMark: identifyingMark?.trim() || '',
      status: CLAIM_STATUSES.PENDING,
      adminNote: '',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    }

    setClaims((prev) => [newClaim, ...prev])

    if (targetItem.status === ITEM_STATUSES.OPEN) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === itemId ? { ...item, status: ITEM_STATUSES.CLAIM_PENDING } : item
        )
      )
    }

    return { ok: true, claim: newClaim }
  }

  function reviewClaim(claimId, decision, adminNote = '') {
    const targetClaim = claims.find((c) => c.id === claimId)
    if (!targetClaim) return

    const now = new Date().toISOString()
    const trimmedNote = adminNote.trim()

    if (decision === CLAIM_STATUSES.APPROVED) {
      setClaims((prev) =>
        prev.map((c) => {
          if (c.id === claimId) {
            return {
              ...c,
              status: CLAIM_STATUSES.APPROVED,
              adminNote: trimmedNote || 'Ownership verified. Approved for handoff.',
              reviewedAt: now,
            }
          }
          if (c.itemId === targetClaim.itemId && c.status === CLAIM_STATUSES.PENDING) {
            return {
              ...c,
              status: CLAIM_STATUSES.REJECTED,
              adminNote: 'Automatically closed because another claim was approved for this item.',
              reviewedAt: now,
            }
          }
          return c
        })
      )

      setItems((prev) =>
        prev.map((item) =>
          item.id === targetClaim.itemId ? { ...item, status: ITEM_STATUSES.RETURNED } : item
        )
      )
      return
    }

    if (decision === CLAIM_STATUSES.REJECTED) {
      const updatedClaims = claims.map((c) =>
        c.id === claimId
          ? {
              ...c,
              status: CLAIM_STATUSES.REJECTED,
              adminNote: trimmedNote || 'Insufficient ownership details provided.',
              reviewedAt: now,
            }
          : c
      )
      setClaims(updatedClaims)

      const hasOtherPending = updatedClaims.some(
        (c) => c.itemId === targetClaim.itemId && c.status === CLAIM_STATUSES.PENDING
      )
      if (!hasOtherPending) {
        setItems((prev) =>
          prev.map((item) =>
            item.id === targetClaim.itemId && item.status === ITEM_STATUSES.CLAIM_PENDING
              ? { ...item, status: ITEM_STATUSES.OPEN }
              : item
          )
        )
      }
    }
  }

  function withdrawClaim(claimId) {
    const targetClaim = claims.find((c) => c.id === claimId)
    if (!targetClaim) return

    const remainingClaims = claims.filter((c) => c.id !== claimId)
    setClaims(remainingClaims)

    const hasOtherPending = remainingClaims.some(
      (c) => c.itemId === targetClaim.itemId && c.status === CLAIM_STATUSES.PENDING
    )
    if (!hasOtherPending) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === targetClaim.itemId && item.status === ITEM_STATUSES.CLAIM_PENDING
            ? { ...item, status: ITEM_STATUSES.OPEN }
            : item
        )
      )
    }
  }

  function resetDemoData() {
    localStorage.setItem(STORAGE_KEYS.ITEMS, JSON.stringify(SEED_ITEMS))
    localStorage.setItem(STORAGE_KEYS.CLAIMS, JSON.stringify(SEED_CLAIMS))
    setItems(SEED_ITEMS)
    setClaims(SEED_CLAIMS)
  }

  return (
    <CampusDataContext.Provider
      value={{
        items,
        claims,
        addItem,
        updateItem,
        updateItemStatus,
        deleteItem,
        submitClaim,
        reviewClaim,
        withdrawClaim,
        resetDemoData,
      }}
    >
      {children}
    </CampusDataContext.Provider>
  )
}

export function useCampusData() {
  const ctx = useContext(CampusDataContext)
  if (!ctx) throw new Error('useCampusData must be used inside CampusDataProvider')
  return ctx
}
