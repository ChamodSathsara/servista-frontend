'use client';

import { useCallback, useEffect, useState } from 'react';
import { BellIcon, CheckCheckIcon } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '../../utils/session';
import { getNotifications, markAllNotificationsRead, markNotificationRead, type UserNotification } from '../../apis/notifications';

export function NotificationBell() {
  const router = useRouter();
  const user = getCurrentUser();
  const [items, setItems] = useState<UserNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const visible = user?.role === 'COORDINATOR';

  const load = useCallback(async () => {
    if (!user?.userId || !visible) return;
    try { setItems(await getNotifications()); } catch { /* keep the dashboard usable */ }
  }, [user?.userId, visible]);

  useEffect(() => {
    if (!visible) return;
    void load();
    const timer = window.setInterval(() => void load(), 30_000);
    return () => window.clearInterval(timer);
  }, [load, visible]);

  if (!visible || !user) return null;
  const unread = items.filter((item) => !item.read).length;

  const select = async (item: UserNotification) => {
    if (!item.read) {
      try {
        const updated = await markNotificationRead(item.notificationId);
        setItems((current) => current.map((value) => value.notificationId === updated.notificationId ? updated : value));
      } catch { /* navigation still gives the coordinator access to the work */ }
    }
    setOpen(false);
    router.push('/new-sales');
  };

  const readAll = async () => {
    setLoading(true);
    try {
      await markAllNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, read: true })));
    } finally { setLoading(false); }
  };

  return <div className="relative">
    <button type="button" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} onClick={() => setOpen((value) => !value)} className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-ink-muted shadow-sm hover:bg-canvas hover:text-brand-700">
      <BellIcon className="h-5 w-5" />
      {unread > 0 && <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white">{unread > 99 ? '99+' : unread}</span>}
    </button>
    {open && <div className="absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <div><h2 className="font-semibold text-ink">Notifications</h2><p className="text-xs text-ink-muted">{unread} unread dispatch{unread === 1 ? '' : 'es'}</p></div>
        {unread > 0 && <button type="button" disabled={loading} onClick={() => void readAll()} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 disabled:opacity-50"><CheckCheckIcon className="h-4 w-4" />Mark all read</button>}
      </div>
      <div className="max-h-96 overflow-y-auto">
        {items.map((item) => <button key={item.notificationId} type="button" onClick={() => void select(item)} className={`block w-full border-b border-line px-4 py-3 text-left last:border-0 hover:bg-brand-50 ${item.read ? 'bg-white' : 'bg-brand-50/60'}`}>
          <div className="flex items-start gap-3">
            <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.read ? 'bg-transparent' : 'bg-brand-600'}`} />
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-ink">{item.title}</span><span className="mt-0.5 block text-sm text-ink-muted">{item.message}</span><span className="mt-2 block text-xs font-medium text-brand-700">{item.company} · {item.division} · {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</span></span>
          </div>
        </button>)}
        {!items.length && <p className="px-5 py-10 text-center text-sm text-ink-muted">No dispatch notifications yet.</p>}
      </div>
    </div>}
  </div>;
}
