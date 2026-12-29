import { AlertTriangle, Bell, Check, Rocket, Star, Telescope, Trash2, X } from 'lucide-react';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

export interface Notification {
  id: string;
  type: 'observable' | 'approach' | 'hazardous' | 'achievement' | 'mission' | 'rare';
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  actionLabel?: string;
  actionData?: any;
}

export interface NotificationsPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notifications?: Notification[];
  onNotificationClick?: (notification: Notification) => void;
  onMarkAsRead?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onDeleteNotification?: (id: string) => void;
  onClearAll?: () => void;
}

const notificationTypeConfig = {
  observable: {
    icon: Telescope,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/30',
    label: 'Observable',
  },
  approach: {
    icon: Star,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
    border: 'border-blue-500/30',
    label: 'Approach',
  },
  hazardous: {
    icon: AlertTriangle,
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/30',
    label: 'Hazardous',
  },
  achievement: {
    icon: Star,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
    border: 'border-purple-500/30',
    label: 'Achievement',
  },
  mission: {
    icon: Rocket,
    color: 'text-green-400',
    bg: 'bg-green-500/10',
    border: 'border-green-500/30',
    label: 'Mission',
  },
  rare: {
    icon: Star,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
    border: 'border-orange-500/30',
    label: 'Rare',
  },
};

function getTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export function NotificationsPanel({
  open,
  onOpenChange,
  notifications = [],
  onNotificationClick,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onClearAll,
}: NotificationsPanelProps) {
  const unreadCount = notifications.filter(n => !n.isRead).length;
  const hasNotifications = notifications.length > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto bg-zinc-950 border-l-2 border-zinc-700">
        <SheetHeader className="border-b-2 border-zinc-800 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-zinc-800 border-2 border-zinc-700">
              <Bell className="h-6 w-6 text-zinc-400" />
            </div>
            <div className="flex-1">
              <SheetTitle className="text-zinc-100 text-xl font-bold uppercase tracking-wider">
                Notifications
              </SheetTitle>
              <SheetDescription className="text-zinc-500 text-xs uppercase tracking-wider mt-1">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </SheetDescription>
            </div>
            {hasNotifications && (
              <button
                onClick={onMarkAllAsRead}
                className="text-xs text-cyan-400 hover:text-cyan-300 uppercase tracking-wider font-bold"
              >
                Mark All Read
              </button>
            )}
          </div>
        </SheetHeader>

        {/* Empty State */}
        {!hasNotifications && (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="p-4 rounded-full bg-zinc-900 border-2 border-zinc-800 mb-4">
              <Bell className="h-8 w-8 text-zinc-600" />
            </div>
            <h3 className="text-zinc-400 font-bold text-sm uppercase tracking-wider mb-2">
              No Notifications
            </h3>
            <p className="text-zinc-500 text-xs max-w-xs leading-relaxed">
              We'll notify you about observable asteroids, new approaches, and achievements.
            </p>
          </div>
        )}

        {/* Notifications List */}
        {hasNotifications && (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const config = notificationTypeConfig[notification.type];
              const Icon = config.icon;
              const timeAgo = getTimeAgo(notification.timestamp);

              return (
                <div
                  key={notification.id}
                  className={`relative group rounded-lg border-2 transition-all ${
                    notification.isRead
                      ? 'bg-zinc-900/50 border-zinc-800'
                      : `${config.bg} ${config.border}`
                  }`}
                >
                  {/* Delete button */}
                  <button
                    onClick={() => onDeleteNotification?.(notification.id)}
                    className="absolute top-2 right-2 p-1.5 rounded bg-zinc-900/80 hover:bg-red-900/80 border border-zinc-800 hover:border-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Delete notification"
                  >
                    <Trash2 className="h-3 w-3 text-zinc-500 hover:text-red-400" />
                  </button>

                  {/* Content */}
                  <button
                    onClick={() => {
                      onNotificationClick?.(notification);
                      if (!notification.isRead) {
                        onMarkAsRead?.(notification.id);
                      }
                    }}
                    className="w-full text-left p-4 pr-10"
                  >
                    <div className="flex items-start gap-3">
                      {/* Icon */}
                      <div className={`p-2 rounded-lg ${config.bg} border ${config.border} flex-shrink-0`}>
                        <Icon className={`h-4 w-4 ${config.color}`} />
                      </div>

                      {/* Text */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider ${config.color}`}
                          >
                            {config.label}
                          </span>
                          <span className="text-xs text-zinc-500">•</span>
                          <span className="text-xs text-zinc-500">{timeAgo}</span>
                          {!notification.isRead && (
                            <span className="ml-auto h-2 w-2 bg-cyan-400 rounded-full flex-shrink-0"></span>
                          )}
                        </div>
                        <h4 className="text-zinc-100 font-bold text-sm mb-1">
                          {notification.title}
                        </h4>
                        <p className="text-zinc-400 text-xs leading-relaxed">
                          {notification.message}
                        </p>
                        {notification.actionLabel && (
                          <div className="mt-2">
                            <span className="text-cyan-400 text-xs font-bold uppercase tracking-wider hover:text-cyan-300">
                              {notification.actionLabel} →
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Actions */}
        {hasNotifications && (
          <div className="mt-6 pt-6 border-t-2 border-zinc-800">
            <button
              onClick={onClearAll}
              className="w-full py-3 px-4 bg-zinc-900 hover:bg-zinc-800 border-2 border-zinc-800 hover:border-zinc-700 rounded-lg text-zinc-400 hover:text-zinc-300 text-xs font-bold uppercase tracking-wider transition-colors"
            >
              Clear All Notifications
            </button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
