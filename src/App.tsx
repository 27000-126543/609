import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import AppLayout from '@/components/Layout/AppLayout';
import { useAuthStore } from '@/store/useAuthStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import type { UserRole } from '@/types';

import Login from '@/pages/Login';
import AdminDashboard from '@/pages/admin/Dashboard';
import AdminCourses from '@/pages/admin/CourseManagement';
import AdminInstructors from '@/pages/admin/UserManagement';
import AdminStudents from '@/pages/admin/UserManagement';
import InstructorDashboard from '@/pages/instructor/Dashboard';
import InstructorCourses from '@/pages/instructor/CourseManagement';
import InstructorCourseware from '@/pages/instructor/CourseManagement';
import InstructorAssignments from '@/pages/instructor/AssignmentManagement';
import StudentDashboard from '@/pages/student/Dashboard';
import StudentCourses from '@/pages/student/CourseBrowse';
import StudentMyCourses from '@/pages/student/MyCourses';
import StudentProgress from '@/pages/student/Progress';
import NotificationsPage from '@/pages/Notifications';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, token, fetchUser } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const initAuth = async () => {
      if (token && !user) {
        await fetchUser();
      }
    };
    void initAuth();
  }, [token, user, fetchUser]);

  useEffect(() => {
    if (!token || !user) {
      navigate('/login', { replace: true });
      return;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      const redirectPath = (() => {
        switch (user.role) {
          case 'admin':
            return '/admin';
          case 'instructor':
            return '/instructor';
          case 'student':
            return '/student';
          default:
            return '/login';
        }
      })();
      navigate(redirectPath, { replace: true });
    }
  }, [token, user, allowedRoles, navigate, location.pathname]);

  if (!token || !user) {
    return null;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, token } = useAuthStore();
  const { fetchNotifications } = useNotificationStore();

  useEffect(() => {
    if (token && user) {
      void fetchNotifications();
    }
  }, [token, user, fetchNotifications]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/courses"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/instructors"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminInstructors userRole="instructor" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminStudents userRole="student" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/courses"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/courseware"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorCourseware />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/assignments"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorAssignments />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/courses"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/my-courses"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentMyCourses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/progress"
          element={
            <ProtectedRoute allowedRoles={['student']}>
              <StudentProgress />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute allowedRoles={['admin', 'instructor', 'student']}>
              <NotificationsPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return <AppRoutes />;
}
