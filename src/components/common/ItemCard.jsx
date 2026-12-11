import { Link } from 'react-router-dom'
import { Calendar, MapPin, Tag, ArrowRight } from 'lucide-react'
import { formatDate } from '../../data/constants'
import { ItemStatusBadge, TypeBadge } from './StatusBadge'

export default function ItemCard({ item }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-md">
      <Link to={`/items/${item.id}`} className="relative block aspect-[3/2] overflow-hidden bg-slate-100">
        <img
          src={item.imageUrl}
          alt={item.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <TypeBadge type={item.type} className="shadow-xs" />
          <ItemStatusBadge status={item.status} className="shadow-xs" />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-navy-700">
          <Tag className="h-3.5 w-3.5 shrink-0" />
          <span>{item.category}</span>
        </div>

        <Link
          to={`/items/${item.id}`}
          className="line-clamp-1 text-base font-semibold text-navy-900 group-hover:text-navy-700"
        >
          {item.title}
        </Link>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm text-slate-600">{item.description}</p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-navy-600" />
            <span className="truncate">{item.location}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-navy-600" />
              {formatDate(item.dateOccurred)}
            </span>
            <Link
              to={`/items/${item.id}`}
              className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:text-navy-900"
            >
              Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}
