import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    api
      .get('/notifications')
      .then(({ data }) => {
        setItems(data.notifications);
        setUnread(data.unread);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const openItem = async (item) => {
    setOpen(false);
    if (!item.isRead) await api.patch(`/notifications/${item._id}/read`).then(load).catch(() => {});
    if (item.link) navigate(item.link);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="btn-outline relative !px-3"
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        onClick={() => {
          if (!open) load();
          setOpen(!open);
        }}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" />
        </svg>
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{unread}</span>
        )}
      </button>
      {open && (
        <div className="fixed left-4 right-4 top-16 z-30 rounded-xl border border-slate-200 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-80">
          <div className="flex items-center justify-between border-b px-4 py-2">
            <strong className="text-sm">Notifications</strong>
            {unread > 0 && (
              <button type="button" className="text-xs font-semibold text-brand-700" onClick={() => api.patch('/notifications/read-all').then(load).catch(() => {})}>
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Nothing new yet.</li>}
            {items.map((item) => (
              <li key={item._id}>
                <button type="button" onClick={() => openItem(item)} className={`w-full px-4 py-3 text-left text-sm hover:bg-slate-50 ${item.isRead ? 'text-slate-500' : 'bg-brand-50 font-medium'}`}>
                  {item.message}
                  <span className="mt-1 block text-xs font-normal text-slate-400">{new Date(item.createdAt).toLocaleString()}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
