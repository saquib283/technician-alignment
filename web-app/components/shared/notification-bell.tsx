'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  data?: Record<string, unknown>;
}

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications?take=10');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.data || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {
      console.error('Failed to fetch notifications:', e);
    }
  }, []);

  useEffect(() => {
     
    fetchNotifications();
    // Poll every 5 minutes for new notifications
    const interval = setInterval(fetchNotifications, 300000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllRead = async () => {
    setIsLoading(true);
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      await fetchNotifications();
    } catch (e) {
      console.error('Failed to mark as read:', e);
    }
    setIsLoading(false);
  };

  const markOneRead = async (id: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: [id] }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {
      console.error('Failed to mark notification as read:', e);
    }
  };

  const getTypeIcon = (type: string) => {
    const iconMap: Record<string, string> = {
      JobAssigned: '📋',
      JobReassigned: '🔄',
      OtpGenerated: '🔑',
      CodesGenerated: '🔐',
      ExternalOnboarded: '👤',
      JobUnsatisfied: '⚠️',
      LowRating: '⭐',
      General: '📢',
    };
    return iconMap[type] || '🔔';
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHrs = Math.floor(diffMin / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.floor(diffHrs / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="relative inline-flex" ref={dropdownRef}>
      <button
        className="relative flex items-center justify-center w-10 h-10 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-sm hover:shadow-md hover:border-brand-300 transition-all text-slate-700 hover:text-brand-700 outline-none focus:ring-2 focus:ring-brand-500/20 group cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell className="w-5 h-5 text-brand-500 transition-transform duration-300" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-[9px] font-bold min-w-[16px] h-[16px] rounded-full flex items-center justify-center px-1 leading-none border-2 border-white animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute top-[calc(100%+8px)] right-0 w-[380px] max-h-[480px] bg-white border border-slate-200 rounded-xl shadow-xl z-[1000] overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
          <div className="flex justify-between items-center px-4 pt-4 pb-3 border-b border-slate-200">
            <h3 className="m-0 text-[15px] font-semibold text-slate-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                className="flex items-center gap-1 bg-transparent border-none text-brand-600 text-xs font-medium cursor-pointer px-2 py-1 rounded-md transition-colors hover:bg-slate-100 disabled:opacity-50"
                onClick={markAllRead}
                disabled={isLoading}
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          <div className="overflow-y-auto max-h-[400px]">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center py-10 px-4 text-slate-400">
                <Bell size={32} strokeWidth={1.5} />
                <p className="mt-2 text-sm">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`flex items-start gap-2.5 px-4 py-3 border-b border-slate-100 cursor-pointer transition-colors relative hover:bg-slate-50 ${!notif.read ? 'bg-brand-50/50' : ''}`}
                  onClick={() => {
                    if (!notif.read) markOneRead(notif.id);
                  }}
                >
                  <span className="text-[20px] shrink-0 mt-0.5">{getTypeIcon(notif.type)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-slate-900 leading-tight">{notif.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5 leading-snug line-clamp-2">{notif.body}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{formatTime(notif.createdAt)}</div>
                  </div>
                  {!notif.read && (
                    <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
