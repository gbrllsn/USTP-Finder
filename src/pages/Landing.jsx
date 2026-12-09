import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Footer from '../components/Footer'
import { Page } from '../components/ui'

const STEPS = [
  ['Sign up', 'Use your USTP email. It takes a minute.'],
  ['Post an item', 'Lost something or found something? Add a photo and where.'],
  ['Search', 'Browse both lists and filter by category.'],
  ['Claim it', 'Describe something only the owner would know. An admin checks it.'],
]

export default function Landing() {
  const { user, loading } = useAuth()
  if (!loading && user) return <Navigate to="/dashboard" replace />

  return (
    <>
      <Page>
        <section className="py-10 text-center sm:py-16">
          <h1 className="text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">
            Lost something on campus?
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-neutral-600">
            USTP Finder helps students find their belongings and return what they find.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/register" className="rounded-lg bg-blue-900 px-6 py-3 font-medium text-white hover:bg-blue-800">
              Create an account
            </Link>
            <Link to="/login" className="rounded-lg border border-neutral-300 px-6 py-3 font-medium text-neutral-800 hover:bg-neutral-50">
              Log in
            </Link>
          </div>
        </section>

        <section className="mt-6">
          <h2 className="mb-4 text-xl font-semibold text-neutral-900">How it works</h2>
          <ol className="grid gap-3 sm:grid-cols-2">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-xl border border-neutral-200 p-4">
                <p className="text-sm font-semibold text-blue-900">Step {i + 1}</p>
                <p className="mt-1 font-medium text-neutral-900">{title}</p>
                <p className="mt-1 text-sm text-neutral-600">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-10 rounded-xl bg-neutral-50 p-5">
          <h2 className="font-semibold text-neutral-900">Safe by design</h2>
          <p className="mt-1 text-sm text-neutral-600">
            Only USTP accounts can join. Passwords are hashed, claim messages are encrypted,
            and every claim is reviewed by an admin before an item is handed over.
          </p>
        </section>
      </Page>
      <Footer />
    </>
  )
}
