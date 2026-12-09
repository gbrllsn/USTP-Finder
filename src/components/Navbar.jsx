import { useEffect, useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { getUnreadCount } from '../services/notifications'
import { useAuth } from '../context/AuthContext'
import { logEvent } from '../services/security'

const link = ({ isActive }) =>
  `text-sm ${isActive ? 'font-semibold text-blue-900' : 'text-neutral-600 hover:text-neutral-900'}`
const tab = ({ isActive }) =>
  `py-3 text-center text-xs ${isActive ? 'font-semibold text-blue-900' : 'text-neutral-600'}`

export default function Navbar() {
  const { user, isAdmin, signOut } = useAuth()
  const logout = async () => { await logEvent('logout'); await signOut() }
  const location = useLocation()
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    if (!user) { setUnread(0); return }
    let ignore = false
    const refresh = () => getUnreadCount().then(res => { if (!ignore) setUnread(Number(res.data) || 0) })
    refresh()
    window.addEventListener('notifications-changed', refresh)
    return () => { ignore = true; window.removeEventListener('notifications-changed', refresh) }
  }, [user, location.pathname])
  const badge = unread > 0 && (
    <span className="ml-1 rounded-full bg-blue-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">{unread > 9 ? '9+' : unread}</span>
  )

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
        <nav className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link to={user ? '/dashboard' : '/'} className="font-semibold text-blue-900">
            USTP Finder
          </Link>
          <div className="hidden items-center gap-6 md:flex">
            {user ? (
              <>
                <NavLink to="/lost" className={link}>Lost</NavLink>
                <NavLink to="/found" className={link}>Found</NavLink>
                <NavLink to="/my-posts" className={link}>My posts</NavLink>
                <NavLink to="/my-claims" className={link}>My claims</NavLink>
                <NavLink to="/notifications" className={link}>Alerts{badge}</NavLink>
                {isAdmin && <NavLink to="/admin" className={link}>Admin</NavLink>}
                <button onClick={logout} className="text-sm text-neutral-600 hover:text-neutral-900">
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={link}>Log in</NavLink>
                <Link to="/register" className="rounded-lg bg-blue-900 px-3 py-1.5 text-sm font-medium text-white">
                  Sign up
                </Link>
              </>
            )}
          </div>
          {!user && (
            <Link to="/login" className="text-sm font-medium text-blue-900 md:hidden">Log in</Link>
          )}
          {user && (
            <button onClick={logout} className="text-sm text-neutral-600 md:hidden">Log out</button>
          )}
        </nav>
      </header>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          <NavLink to="/lost" className={tab}>Lost</NavLink>
          <NavLink to="/found" className={tab}>Found</NavLink>
          <NavLink to="/my-posts" className={tab}>My posts</NavLink>
          <NavLink to="/my-claims" className={tab}>Claims</NavLink>
          <NavLink to="/notifications" className={tab}>Alerts{badge}</NavLink>
        </nav>
      )}
    </>
  )
}


