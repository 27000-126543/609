import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotificationStore } from '@/store/useNotificationStore';

export default function AppLayout() {
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const { fetchNotifications } = useNotificationStore();

  useEffect(() => {
    if (!token || !user) {
      navigate('/login');
      return;
    }
    fetchNotifications();
  }, [token, user, navigate, fetchNotifications]);

  if (!user) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar userRole={user.role} />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
