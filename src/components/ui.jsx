// Shared UI pieces. One accent color (navy) so the look stays calm and consistent.
import { Link } from 'react-router-dom'

export function Page({ children, narrow = false }) {
  return (
    <main className={`mx-auto px-4 py-8 pb-28 md:pb-12 ${narrow ? 'max-w-md' : 'max-w-4xl'}`}>
      {children}
    </main>
  )
}

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-blue-900 text-white hover:bg-blue-800',
    quiet: 'border border-neutral-300 text-neutral-800 hover:bg-neutral-50',
  }
  return (
    <button
      className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Field({ label, hint, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-neutral-800">{label}</span>
      <input
        className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900"
        {...props}
      />
      {hint && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
    </label>
  )
}

export function Select({ label, children, ...props }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-900"
        {...props}
      >
        {children}
      </select>
    </label>
  )
}

export function Spinner() {
  return <p className="py-10 text-center text-sm text-neutral-500">Loading...</p>
}

export function ErrorMessage({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
      {children}
    </p>
  )
}

const BADGES = {
  open: 'bg-blue-50 text-blue-900',
  claimed: 'bg-amber-50 text-amber-900',
  returned: 'bg-green-50 text-green-900',
  resolved: 'bg-green-50 text-green-900',
}
export function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGES[status] || 'bg-neutral-100 text-neutral-700'}`}>
      {status}
    </span>
  )
}

export function EmptyState({ title, action }) {
  return (
    <div className="py-14 text-center">
      <p className="text-neutral-700">{title}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}

export const TextLink = ({ to, children }) => (
  <Link to={to} className="font-medium text-blue-900 underline underline-offset-2">
    {children}
  </Link>
)
