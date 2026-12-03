import { useEffect, useState } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getUnreadCount } from "../services/notifications";

const link = ({ isActive }) =>
  `text-sm ${isActive ? "font-semibold text-blue-900" : "text-neutral-600 hover:text-neutral-900"}`;
const tab = ({ isActive }) =>
  `py-3 text-center text-xs ${isActive ? "font-semibold text-blue-900" : "text-neutral-600"}`;

function useUnreadCount(userId) {
  const { pathname } = useLocation();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let ignore = false;
    const load = () =>
      getUnreadCount().then((res) => {
        if (!ignore && !res.error) setCount(res.data ?? 0);
      });
    load();
    window.addEventListener("notifications-changed", load);
    return () => {
      ignore = true;
      window.removeEventListener("notifications-changed", load);
    };
  }, [userId, pathname]);

  return userId ? count : 0;
}

function Badge({ count }) {
  if (!count) return null;
  return (
    <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-blue-900 px-1.5 text-xs font-medium text-white">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export default function Navbar() {
  const { user, isAdmin, signOut } = useAuth();
  const unread = useUnreadCount(user?.id);

  return (
    <>
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
        <nav className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <Link
            to={user ? "/dashboard" : "/"}
            className="font-semibold text-blue-900"
          >
            USTP Finder
          </Link>
          <div className="hidden items-center gap-6 md:flex">
            {user ? (
              <>
                <NavLink to="/lost" className={link}>
                  Lost
                </NavLink>
                <NavLink to="/found" className={link}>
                  Found
                </NavLink>
                <NavLink to="/my-posts" className={link}>
                  My posts
                </NavLink>
                <NavLink to="/my-claims" className={link}>
                  My claims
                </NavLink>
                <NavLink to="/notifications" className={link}>
                  Notifications
                  <Badge count={unread} />
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={link}>
                    Admin
                  </NavLink>
                )}
                <button
                  onClick={signOut}
                  className="text-sm text-neutral-600 hover:text-neutral-900"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={link}>
                  Log in
                </NavLink>
                <Link
                  to="/register"
                  className="rounded-lg bg-blue-900 px-3 py-1.5 text-sm font-medium text-white"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
          {!user && (
            <Link
              to="/login"
              className="text-sm font-medium text-blue-900 md:hidden"
            >
              Log in
            </Link>
          )}
          {user && (
            <div className="flex items-center gap-4 md:hidden">
              <NavLink to="/notifications" className={link}>
                Alerts
                <Badge count={unread} />
              </NavLink>
              <button onClick={signOut} className="text-sm text-neutral-600">
                Log out
              </button>
            </div>
          )}
        </nav>
      </header>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
          <NavLink to="/lost" className={tab}>
            Lost
          </NavLink>
          <NavLink to="/found" className={tab}>
            Found
          </NavLink>
          <NavLink to="/my-posts" className={tab}>
            My posts
          </NavLink>
          <NavLink to="/my-claims" className={tab}>
            Claims
          </NavLink>
        </nav>
      )}
    </>
  );
}
