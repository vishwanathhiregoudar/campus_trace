import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy-800">
        <Compass className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-bold text-navy-900">404 — Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-500">
        The page you requested could not be found on CampusTrace.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
      >
        Go to Dashboard
      </Link>
    </div>
  )
}
