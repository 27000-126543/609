import { useState, useEffect } from 'react';
import { Bell, BookOpen, Award, AlertCircle, MessageSquare, Settings, Check, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { useNotificationStore } from '@/store/useNotificationStore';
import { formatDate } from '@/utils/formatters';
import type { Notification, NotificationType } from '@/types';

const typeIcons: Record<NotificationType, typeof Bell> = {
  course_start: BookOpen,
  enrollment: Award,
  grade: Award,
  assignment: MessageSquare,
  system: Settings,
};

const typeColors: Record<NotificationType, string> = {
  course_start: 'bg-blue-100 text-blue-600',
  enrollment: 'bg-green-100 text-green-600',
  grade: 'bg-yellow-100 text-yellow-600',
  assignment: 'bg-purple-100 text-purple-600',
  system: 'bg-gray-100 text-gray-600',
};

const typeLabels: Record<NotificationType, string> = {
  course_start: '课程通知',
  enrollment: '报名通知',
  grade: '成绩通知',
  assignment: '作业通知',
  system: '系统通知',
};

const tabs = [
  { key: 'all', label: '全部' },
  { key: 'unread', label: '未读' },
  { key: 'read', label: '已读' },
] as const;

export default function Notifications() {
  const { notifications, unreadCount, isLoading, fetchNotifications, markAsRead, markAllAsRead } = useNotificationStore();
  const [activeTab, setActiveTab] = useState<typeof tabs[number]['key']>('all');
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const filteredNotifications = notifications.filter(n => {
    if (activeTab === 'unread') return !n.isRead;
    if (activeTab === 'read') return n.isRead;
    return true;
  });

  const handleMarkAsRead = async (id: number) => {
    try {
      await markAsRead(id);
    } catch {
      setToast({ isOpen: true, message: '操作失败', type: 'error' });
    }
  };

  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;
    try {
      await markAllAsRead();
      setToast({ isOpen: true, message: '全部已标记为已读', type: 'success' });
    } catch {
      setToast({ isOpen: true, message: '操作失败', type: 'error' });
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }
  };

  const groupByDate = (items: Notification[]) => {
    const groups: Record<string, Notification[]> = {};
    items.forEach(item => {
      const date = formatDate(item.createdAt, 'YYYY-MM-DD');
      if (!groups[date]) groups[date] = [];
      groups[date].push(item);
    });
    return groups;
  };

  const groupedNotifications = groupByDate(filteredNotifications);

  const getDateLabel = (date: string) => {
    const today = formatDate(new Date(), 'YYYY-MM-DD');
    const yesterday = formatDate(new Date(Date.now() - 86400000), 'YYYY-MM-DD');
    if (date === today) return '今天';
    if (date === yesterday) return '昨天';
    return date;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">通知中心</h1>
          <p className="text-gray-500 mt-1">查看您的所有通知消息</p>
        </div>
        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <Badge variant="warning" className="text-sm">
              {unreadCount} 条未读
            </Badge>
          )}
          <Button variant="secondary" onClick={handleMarkAllAsRead} disabled={unreadCount === 0}>
            <CheckCheck size={18} className="mr-2" />全部已读
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="flex border-b border-gray-100">
          {tabs.map((tab) => {
            const count = tab.key === 'all' 
              ? notifications.length 
              : tab.key === 'unread' 
                ? unreadCount 
                : notifications.length - unreadCount;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex-1 px-6 py-4 text-sm font-medium transition-colors relative ${
                  activeTab === tab.key
                    ? 'text-blue-600'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {tab.label}
                <Badge variant={activeTab === tab.key ? 'info' : 'default'} className="ml-2">
                  {count}
                </Badge>
                {activeTab === tab.key && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {filteredNotifications.length === 0 ? (
            <div className="text-center py-16 text-gray-400">
              <Bell size={48} className="mx-auto mb-4 opacity-50" />
              <p>暂无{tabs.find(t => t.key === activeTab)?.label}通知</p>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(groupedNotifications).map(([date, items]) => (
                <div key={date} className="animate-in slide-in-from-bottom-4 duration-300">
                  <h3 className="text-sm font-medium text-gray-500 mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 bg-gray-300 rounded-full" />
                    {getDateLabel(date)}
                  </h3>
                  <div className="space-y-2 ml-4">
                    {items.map((notification, index) => {
                      const Icon = typeIcons[notification.type];
                      return (
                        <div
                          key={notification.id}
                          onClick={() => handleNotificationClick(notification)}
                          className={`relative flex gap-4 p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                            notification.isRead
                              ? 'bg-white hover:bg-gray-50'
                              : 'bg-blue-50/50 hover:bg-blue-50 border border-blue-100'
                          }`}
                          style={{ animationDelay: `${index * 30}ms` }}
                        >
                          {!notification.isRead && (
                            <div className="absolute top-4 right-4 w-2 h-2 bg-blue-500 rounded-full" />
                          )}
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${typeColors[notification.type]}`}>
                            <Icon size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium text-gray-900">{notification.title}</h4>
                              <Badge variant="default" className="text-xs">
                                {typeLabels[notification.type]}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{notification.content}</p>
                            <div className="flex items-center gap-3 text-xs text-gray-400">
                              <span>{formatDate(notification.createdAt, 'HH:mm')}</span>
                              {notification.isRead && (
                                <span className="flex items-center gap-1 text-green-500">
                                  <Check size={12} />已读
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Toast
        type={toast.type}
        message={toast.message}
        isOpen={toast.isOpen}
        onClose={() => setToast({ ...toast, isOpen: false })}
      />
    </div>
  );
}
