import { Compass } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-medium text-navy-900">
          <Compass className="h-4 w-4 text-navy-700" />
          <span>CampusTrace — University Lost &amp; Found Management System</span>
        </div>
        <p>Campus Safety &amp; Student Union Lost &amp; Found Desk • Hall 101</p>
      </div>
    </footer>
  )
}
