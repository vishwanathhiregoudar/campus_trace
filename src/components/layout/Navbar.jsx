import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  PackagePlus,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export default function Navbar() {
  const { currentUser, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  function handleLogout() {
    logout()
    setMobileOpen(false)
    navigate('/login')
  }

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-white/15 text-white'
        : 'text-navy-100 hover:bg-white/10 hover:text-white'
    }`

  const mobileLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
      isActive ? 'bg-navy-800 text-white' : 'text-navy-100 hover:bg-navy-800/70'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-900 text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-navy-900 shadow-xs">
              <Compass className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-white">
                CampusTrace
              </span>
              <span className="hidden text-[11px] font-medium text-navy-200 sm:block">
                University Lost &amp; Found
              </span>
            </div>
          </Link>

          {currentUser && (
            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </NavLink>
              <NavLink to="/items" className={navLinkClass}>
                <Search className="h-4 w-4" />
                Browse Items
              </NavLink>
              <NavLink to="/report-lost" className={navLinkClass}>
                <PackagePlus className="h-4 w-4" />
                Report Lost
              </NavLink>
              <NavLink to="/report-found" className={navLinkClass}>
                <PackagePlus className="h-4 w-4" />
                Report Found
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4 text-amber-300" />
                  Admin
                </NavLink>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          {currentUser ? (
            <>
              <div className="hidden items-center gap-2 md:flex">
                <NavLink
                  to="/profile"
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium ${
                      isActive
                        ? 'border-white/40 bg-white/15 text-white'
                        : 'border-navy-700 bg-navy-800/70 text-navy-100 hover:bg-navy-800 hover:text-white'
                    }`
                  }
                >
                  <User className="h-4 w-4" />
                  <span>{currentUser.name}</span>
                  {isAdmin && (
                    <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-200">
                      Admin
                    </span>
                  )}
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-navy-700 px-3 py-1.5 text-sm font-medium text-navy-100 hover:bg-navy-800 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="inline-flex items-center justify-center rounded-lg p-2 text-navy-100 hover:bg-navy-800 md:hidden"
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-navy-100 hover:bg-white/10 hover:text-white"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 hover:bg-navy-50"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>

      {currentUser && mobileOpen && (
        <div className="border-t border-navy-800 bg-navy-900 px-4 py-3 md:hidden">
          <div className="mb-3 flex items-center justify-between rounded-lg bg-navy-800/80 px-3 py-2">
            <div>
              <p className="text-sm font-semibold text-white">{currentUser.name}</p>
              <p className="text-xs text-navy-200">{currentUser.studentId}</p>
            </div>
            {isAdmin && (
              <span className="rounded bg-amber-400/20 px-2 py-0.5 text-xs font-semibold text-amber-200">
                Admin
              </span>
            )}
          </div>
          <nav className="space-y-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </NavLink>
            <NavLink to="/items" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
              <Search className="h-4 w-4" />
              Browse Items
            </NavLink>
            <NavLink
              to="/report-lost"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkClass}
            >
              <PackagePlus className="h-4 w-4" />
              Report Lost Item
            </NavLink>
            <NavLink
              to="/report-found"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkClass}
            >
              <PackagePlus className="h-4 w-4" />
              Report Found Item
            </NavLink>
            <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
              <User className="h-4 w-4" />
              Profile &amp; My Reports
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <ShieldCheck className="h-4 w-4 text-amber-300" />
                Admin Dashboard
              </NavLink>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-rose-200 hover:bg-navy-800"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </nav>
        </div>
      )}
    </header>
  )
}
