import { Link } from 'react-router-dom'
import { Page } from '../components/ui'

export default function NotFound() {
  return (
    <Page narrow>
      <div className="py-16 text-center">
        <p className="text-5xl font-semibold text-blue-900">404</p>
        <h1 className="mt-3 text-xl font-semibold text-neutral-900">We could not find that page</h1>
        <p className="mt-2 text-neutral-600">The link may be old, or the page may have moved.</p>
        <Link to="/" className="mt-6 inline-block rounded-lg bg-blue-900 px-5 py-2.5 text-sm font-medium text-white">
          Go to the home page
        </Link>
      </div>
    </Page>
  )
}
