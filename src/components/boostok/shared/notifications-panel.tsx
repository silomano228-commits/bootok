'use client';

import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { formatDate } from '@/lib/format';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Video,
  CheckCircle2,
  XCircle,
  Wallet,
  AlertTriangle,
  Bell,
  CheckCheck,
} from 'lucide-react';
import type { NotificationType } from '@/lib/types';

const NOTIF_ICONS: Record<NotificationType, React.ReactNode> = {
  NEW_MISSION: <Video className="w-4 h-4 text-emerald-600" />,
  MISSION_VALIDATED: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
  WITHDRAWAL_ACCEPTED: <Wallet className="w-4 h-4 text-emerald-600" />,
  CAMPAIGN_COMPLETED: <Video className="w-4 h-4 text-blue-600" />,
  CAMPAIGN_APPROVED: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
  CAMPAIGN_REFUSED: <XCircle className="w-4 h-4 text-rose-600" />,
  WITHDRAWAL_REFUSED: <XCircle className="w-4 h-4 text-rose-600" />,
  REPUTATION_WARNING: <AlertTriangle className="w-4 h-4 text-amber-600" />,
};

function useNotifications(open: boolean) {
  const { user, notifications, setNotifications, markNotificationRead, unreadNotifications } = useAuthStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && user) {
      fetchNotifications();
    }
  }, [open, user]);

  const fetchNotifications = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/notifications?userId=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    markNotificationRead(id);
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
    } catch {
      // silent
    }
  };

  const handleMarkAllRead = async () => {
    if (!user) return;
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true, userId: user.id }),
      });
      const updated = notifications.map((n) => ({ ...n, read: true }));
      setNotifications(updated);
    } catch {
      // silent
    }
  };

  return { notifications, unreadNotifications, loading, handleMarkRead, handleMarkAllRead };
}

/* ========== Desktop: absolute dropdown panel ========== */

interface NotificationsPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function NotificationsPanel({ open, onClose }: NotificationsPanelProps) {
  const { notifications, unreadNotifications, loading, handleMarkRead, handleMarkAllRead } = useNotifications(open);

  if (!open) return null;

  return (
    <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-card border border-border rounded-xl shadow-xl z-50 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4" />
          <span className="font-semibold text-sm">Notifications</span>
          {unreadNotifications > 0 && (
            <Badge variant="default" className="text-xs px-1.5 py-0">
              {unreadNotifications}
            </Badge>
          )}
        </div>
        {unreadNotifications > 0 && (
          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={handleMarkAllRead}>
            <CheckCheck className="w-3 h-3 mr-1" />
            Tout marquer comme lu
          </Button>
        )}
      </div>
      <ScrollArea className="max-h-80">
        <NotificationList notifications={notifications} loading={loading} onMarkRead={handleMarkRead} />
      </ScrollArea>
    </div>
  );
}

/* ========== Mobile: inline content for Sheet ========== */

export function NotificationsPanelSheet() {
  const { notifications, unreadNotifications, loading, handleMarkRead, handleMarkAllRead } = useNotifications(true);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5" />
          <span className="font-semibold">Notifications</span>
          {unreadNotifications > 0 && (
            <Badge variant="default" className="text-xs px-1.5 py-0">
              {unreadNotifications}
            </Badge>
          )}
        </div>
        {unreadNotifications > 0 && (
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={handleMarkAllRead}>
            <CheckCheck className="w-3.5 h-3.5 mr-1" />
            Tout lire
          </Button>
        )}
      </div>
      <ScrollArea className="flex-1">
        <NotificationList notifications={notifications} loading={loading} onMarkRead={handleMarkRead} />
      </ScrollArea>
    </div>
  );
}

/* ========== Shared notification list ========== */

function NotificationList({
  notifications,
  loading,
  onMarkRead,
}: {
  notifications: { id: string; title: string; message: string; read: boolean; type: NotificationType; createdAt: string }[];
  loading: boolean;
  onMarkRead: (id: string) => void;
}) {
  if (loading) {
    return (
      <div className="p-4 space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-muted" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 bg-muted rounded w-3/4" />
              <div className="h-2 bg-muted rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="p-8 text-center text-muted-foreground text-sm">
        Aucune notification
      </div>
    );
  }

  return (
    <div className="divide-y">
      {notifications.map((notif) => (
        <button
          key={notif.id}
          className={`w-full text-left p-4 hover:bg-muted/50 transition-colors flex gap-3 cursor-pointer ${
            !notif.read ? 'bg-primary/5' : ''
          }`}
          onClick={() => {
            if (!notif.read) onMarkRead(notif.id);
          }}
        >
          <div className="mt-0.5">
            {NOTIF_ICONS[notif.type] || <Bell className="w-4 h-4 text-muted-foreground" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className={`text-sm ${!notif.read ? 'font-semibold' : 'font-medium'}`}>
                {notif.title}
              </p>
              {!notif.read && (
                <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
              {notif.message}
            </p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              {formatDate(notif.createdAt)}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}