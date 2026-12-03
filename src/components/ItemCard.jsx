import { Link } from 'react-router-dom'
import { StatusBadge } from './ui'

// type: 'lost' | 'found'
export default function ItemCard({ item, type }) {
  const place = type === 'lost' ? item.last_seen_location : item.found_location
  const date = type === 'lost' ? item.date_lost : item.date_found
  return (
    <Link
      to={`/${type}/${item.id}`}
      className="flex gap-3 rounded-xl border border-neutral-200 p-3 hover:border-neutral-400"
    >
      {item.image_url ? (
        <img src={item.image_url} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs text-neutral-400">
          No photo
        </div>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-medium text-neutral-900">{item.title}</h3>
          <StatusBadge status={item.status} />
        </div>
        <p className="mt-0.5 text-sm text-neutral-600">{item.category}</p>
        <p className="text-sm text-neutral-500">{place}, {date}</p>
      </div>
    </Link>
  )
}
