import { createContext, useContext, useEffect, useState } from 'react'
import { STORAGE_KEYS, generateId } from '../data/constants'
import { SEED_USERS } from '../data/seedData'

const AuthContext = createContext(null)

function readStoredUsers() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // Fall back to seed users if storage is malformed
  }
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(SEED_USERS))
  return SEED_USERS
}

function readStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(readStoredUsers)
  const [currentUser, setCurrentUser] = useState(readStoredSession)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
  }, [users])

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser))
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
    }
  }, [currentUser])

  function login({ identifier, password }) {
    const normalized = identifier.trim().toLowerCase()
    const match = users.find(
      (u) =>
        (u.email.toLowerCase() === normalized || u.studentId.toLowerCase() === normalized) &&
        u.password === password
    )

    if (!match) {
      return { ok: false, error: 'Invalid university email/Student ID or password.' }
    }

    const { password: _, ...safeUser } = match
    setCurrentUser(safeUser)
    return { ok: true, user: safeUser }
  }

  function register({ name, studentId, email, department, phone, password }) {
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedStudentId = studentId.trim().toUpperCase()

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'An account with this university email already exists.' }
    }

    if (users.some((u) => u.studentId.toUpperCase() === normalizedStudentId)) {
      return { ok: false, error: 'This Student ID is already registered.' }
    }

    const newUser = {
      id: generateId('user'),
      name: name.trim(),
      studentId: normalizedStudentId,
      email: normalizedEmail,
      password,
      department: department.trim(),
      phone: phone.trim(),
      role: 'student',
      createdAt: new Date().toISOString(),
    }

    setUsers((prev) => [...prev, newUser])
    const { password: _, ...safeUser } = newUser
    setCurrentUser(safeUser)
    return { ok: true, user: safeUser }
  }

  function logout() {
    setCurrentUser(null)
  }

  function updateProfile(updates) {
    if (!currentUser) return { ok: false, error: 'Not authenticated.' }

    const cleaned = {
      name: updates.name?.trim() || currentUser.name,
      department: updates.department?.trim() || currentUser.department,
      phone: updates.phone?.trim() ?? currentUser.phone,
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === currentUser.id ? { ...u, ...cleaned } : u))
    )
    setCurrentUser((prev) => (prev ? { ...prev, ...cleaned } : prev))
    return { ok: true }
  }

  function resetSeedUsers() {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(SEED_USERS))
    setUsers(SEED_USERS)
    if (currentUser) {
      const stillExists = SEED_USERS.find((u) => u.id === currentUser.id)
      if (stillExists) {
        const { password: _, ...safe } = stillExists
        setCurrentUser(safe)
      } else {
        setCurrentUser(null)
      }
    }
  }

  const safeUsers = users.map(({ password: _, ...rest }) => rest)

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users: safeUsers,
        isAuthenticated: Boolean(currentUser),
        isAdmin: currentUser?.role === 'admin',
        login,
        register,
        logout,
        updateProfile,
        resetSeedUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
