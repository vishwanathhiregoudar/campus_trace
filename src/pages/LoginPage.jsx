import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Compass, Lock, Mail, ShieldCheck, UserCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectPath = location.state?.from?.pathname || '/'

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (isAuthenticated) {
    return <Navigate to={redirectPath} replace />
  }

  function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const res = login({ identifier, password })
    if (!res.ok) {
      setError(res.error)
      return
    }
    navigate(res.user.role === 'admin' && redirectPath === '/' ? '/admin' : redirectPath, {
      replace: true,
    })
  }

  function loginWithDemo(demoIdentifier, demoPassword) {
    setError('')
    const res = login({ identifier: demoIdentifier, password: demoPassword })
    if (res.ok) {
      navigate(res.user.role === 'admin' ? '/admin' : '/', { replace: true })
    } else {
      setError(res.error)
    }
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:my-6 md:grid md:grid-cols-12">
      <div className="flex flex-col justify-between bg-navy-900 p-8 text-white md:col-span-5">
        <div>
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-navy-900">
            <Compass className="h-6 w-6" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight">CampusTrace</h1>
          <p className="mt-2 text-sm leading-relaxed text-navy-100">
            Official university portal for reporting lost belongings, logging found items, and
            verifying ownership claims across campus.
          </p>
        </div>

        <div className="mt-8 space-y-3 border-t border-navy-800 pt-6 text-xs text-navy-200">
          <p className="font-semibold uppercase tracking-wider text-navy-100">
            Quick Demo Access
          </p>
          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => loginWithDemo('alex.rivera@campus.edu', 'student123')}
              className="flex items-center justify-between rounded-lg border border-navy-700 bg-navy-800/80 px-3 py-2 text-left text-xs font-medium text-white hover:bg-navy-800"
            >
              <span className="inline-flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-navy-300" />
                Sign in as Student (Alex)
              </span>
              <span className="text-[11px] text-navy-300">Demo</span>
            </button>
            <button
              type="button"
              onClick={() => loginWithDemo('admin@campus.edu', 'admin123')}
              className="flex items-center justify-between rounded-lg border border-navy-700 bg-navy-800/80 px-3 py-2 text-left text-xs font-medium text-white hover:bg-navy-800"
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-300" />
                Sign in as Campus Admin
              </span>
              <span className="text-[11px] text-navy-300">Demo</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-8 md:col-span-7">
        <h2 className="text-xl font-bold text-navy-900">Sign in to your account</h2>
        <p className="mt-1 text-sm text-slate-500">
          Use your university email or Student ID to continue.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium text-navy-900">
              University Email or Student ID
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="alex.rivera@campus.edu or STU-2026-0412"
                className="w-full rounded-lg border border-slate-300 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-navy-900">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-300 py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/15 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
          >
            Sign In
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
          New student on campus?{' '}
          <Link to="/register" className="font-semibold text-navy-700 hover:text-navy-900">
            Create a student account
          </Link>
        </div>
      </div>
    </div>
  )
}
