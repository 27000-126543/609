import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  GraduationCap,
  FileText,
  Bell,
  UserCog,
  BookMarked,
  BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';

interface SidebarProps {
  userRole: UserRole;
}

interface MenuItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const menuItems: MenuItem[] = [
  {
    to: '/admin',
    label: '控制台',
    icon: <LayoutDashboard size={20} />,
    roles: ['admin'],
  },
  {
    to: '/admin/courses',
    label: '课程管理',
    icon: <BookOpen size={20} />,
    roles: ['admin'],
  },
  {
    to: '/admin/instructors',
    label: '讲师管理',
    icon: <UserCog size={20} />,
    roles: ['admin'],
  },
  {
    to: '/admin/students',
    label: '学生管理',
    icon: <Users size={20} />,
    roles: ['admin'],
  },
  {
    to: '/instructor',
    label: '控制台',
    icon: <LayoutDashboard size={20} />,
    roles: ['instructor'],
  },
  {
    to: '/instructor/courses',
    label: '我的课程',
    icon: <BookOpen size={20} />,
    roles: ['instructor'],
  },
  {
    to: '/instructor/courseware',
    label: '课件管理',
    icon: <BookMarked size={20} />,
    roles: ['instructor'],
  },
  {
    to: '/instructor/assignments',
    label: '作业管理',
    icon: <FileText size={20} />,
    roles: ['instructor'],
  },
  {
    to: '/student',
    label: '控制台',
    icon: <LayoutDashboard size={20} />,
    roles: ['student'],
  },
  {
    to: '/student/courses',
    label: '课程广场',
    icon: <BookOpen size={20} />,
    roles: ['student'],
  },
  {
    to: '/student/my-courses',
    label: '我的课程',
    icon: <GraduationCap size={20} />,
    roles: ['student'],
  },
  {
    to: '/student/progress',
    label: '学习进度',
    icon: <BarChart3 size={20} />,
    roles: ['student'],
  },
  {
    to: '/notifications',
    label: '通知中心',
    icon: <Bell size={20} />,
    roles: ['admin', 'instructor', 'student'],
  },
];

export default function Sidebar({ userRole }: SidebarProps) {
  const location = useLocation();
  const filteredItems = menuItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside className="w-64 bg-white border-r border-gray-200 min-h-screen">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-gray-800">在线教育平台</h1>
      </div>
      <nav className="p-4">
        <ul className="space-y-1">
          {filteredItems.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3 rounded-lg transition-colors',
                    isActive
                      ? 'bg-blue-50 text-blue-600 font-medium'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
