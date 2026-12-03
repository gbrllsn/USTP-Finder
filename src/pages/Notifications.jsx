import { useEffect, useState } from "react";
import {
  getMyNotifications,
  markNotificationRead,
} from "../services/notifications";
import {
  Page,
  Button,
  Spinner,
  ErrorMessage,
  EmptyState,
} from "../components/ui";

// Set to true to design the page while Sean's service is still a stub.
// Set back to false (or delete FAKE) before opening your Pull Request.
const USE_FAKE = false;
const FAKE = [
  {
    id: "1",
    message: "Your claim was approved.",
    is_read: false,
    created_at: new Date(Date.now() - 5 * 60e3).toISOString(),
  },
  {
    id: "2",
    message: "Your claim was rejected.",
    is_read: false,
    created_at: new Date(Date.now() - 3 * 3600e3).toISOString(),
  },
  {
    id: "3",
    message: "Your claim was approved.",
    is_read: true,
    created_at: new Date(Date.now() - 2 * 86400e3).toISOString(),
  },
];

function timeAgo(iso) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(iso).toLocaleDateString();
}

// Tells the Navbar to refresh its unread badge
const announce = () => window.dispatchEvent(new Event("notifications-changed"));

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false;
    const load = USE_FAKE
      ? Promise.resolve({ data: FAKE, error: null })
      : getMyNotifications();
    load.then((res) => {
      if (ignore) return;
      const list = [...(res.data ?? [])].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at),
      );
      setItems(list);
      setError(res.error);
      setLoading(false);
    });
    return () => {
      ignore = true;
    };
  }, []);

  const setRead = (ids) =>
    setItems((prev) =>
      prev.map((n) => (ids.includes(n.id) ? { ...n, is_read: true } : n)),
    );

  async function markRead(id) {
    setRead([id]); // update the screen right away
    if (USE_FAKE) return;
    const res = await markNotificationRead(id);
    if (res.error) {
      setError(res.error);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: false } : n)),
      );
    }
    announce();
  }

  async function markAllRead() {
    const unread = items.filter((n) => !n.is_read);
    setRead(unread.map((n) => n.id));
    if (USE_FAKE) return;
    const results = await Promise.all(
      unread.map((n) => markNotificationRead(n.id)),
    );
    const failed = results.find((r) => r.error);
    if (failed) setError(failed.error);
    announce();
  }

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <Page>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">
          Notifications
        </h1>
        {unreadCount > 0 && (
          <Button variant="quiet" onClick={markAllRead}>
            Mark all read
          </Button>
        )}
      </div>

      <div className="mt-5 space-y-3">
        <ErrorMessage>{error}</ErrorMessage>
        {loading ? (
          <Spinner />
        ) : items.length === 0 ? (
          <EmptyState title="No notifications yet." />
        ) : (
          items.map((n) => {
            const body = (
              <>
                {!n.is_read && (
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-900"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm ${n.is_read ? "text-neutral-600" : "font-medium text-neutral-900"}`}
                  >
                    {n.message}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {timeAgo(n.created_at)}
                  </p>
                </div>
                {!n.is_read && (
                  <span className="sr-only">Unread. Tap to mark as read.</span>
                )}
              </>
            );
            return n.is_read ? (
              <div
                key={n.id}
                className="flex gap-3 rounded-xl border border-neutral-200 p-4"
              >
                {body}
              </div>
            ) : (
              <button
                key={n.id}
                onClick={() => markRead(n.id)}
                className="flex w-full gap-3 rounded-xl border border-blue-900/30 bg-blue-50/50 p-4 text-left"
              >
                {body}
              </button>
            );
          })
        )}
      </div>
    </Page>
  );
}
