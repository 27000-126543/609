import { useState, useEffect } from 'react';
import { BookOpen, Users, GraduationCap, Clock, Plus, UserPlus, FileText, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { coursesApi } from '@/api/courses';
import { usersApi } from '@/api/users';
import { enrollmentsApi } from '@/api/enrollments';
import { formatDate } from '@/utils/formatters';
import type { CourseWithDetails, User, EnrollmentWithDetails } from '@/types';

const statusColors: Record<string, string> = {
  draft: 'bg-gray-400',
  published: 'bg-green-500',
  completed: 'bg-blue-500',
};

const statusLabels: Record<string, string> = {
  draft: '草稿',
  published: '进行中',
  completed: '已完成',
};

export default function AdminDashboard() {
  const [courses, setCourses] = useState<CourseWithDetails[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [recentEnrollments, setRecentEnrollments] = useState<EnrollmentWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [coursesRes, instructorsRes, studentsRes, enrollmentsRes] = await Promise.all([
        coursesApi.getCourses(),
        usersApi.getUsers('instructor'),
        usersApi.getUsers('student'),
        enrollmentsApi.getEnrollments(),
      ]);

      if (coursesRes.success && coursesRes.data) setCourses(coursesRes.data);
      if (instructorsRes.success && instructorsRes.data) setInstructors(instructorsRes.data);
      if (studentsRes.success && studentsRes.data) setStudents(studentsRes.data);
      if (enrollmentsRes.success && enrollmentsRes.data) {
        setRecentEnrollments(enrollmentsRes.data.slice(0, 5));
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const stats = [
    { label: '课程总数', value: courses.length, icon: BookOpen, color: 'from-blue-500 to-blue-600' },
    { label: '学员总数', value: students.length, icon: Users, color: 'from-green-500 to-green-600' },
    { label: '讲师总数', value: instructors.length, icon: GraduationCap, color: 'from-purple-500 to-purple-600' },
    { label: '进行中课程', value: courses.filter(c => c.status === 'published').length, icon: Clock, color: 'from-orange-500 to-orange-600' },
  ];

  const quickActions = [
    { label: '新建课程', icon: Plus, color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
    { label: '添加讲师', icon: UserPlus, color: 'bg-green-50 text-green-600 hover:bg-green-100' },
    { label: '添加学员', icon: Users, color: 'bg-purple-50 text-purple-600 hover:bg-purple-100' },
  ];

  const statusDistribution = ['draft', 'published', 'completed'].map(status => ({
    status,
    count: courses.filter(c => c.status === status).length,
    percentage: courses.length ? (courses.filter(c => c.status === status).length / courses.length) * 100 : 0,
  }));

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
          <h1 className="text-2xl font-bold text-gray-900">管理员首页</h1>
          <p className="text-gray-500 mt-1">欢迎回来，这是平台运营概览</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }, index) => (
          <div
            key={label}
            className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300 animate-in slide-in-from-bottom-4"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
              </div>
              <div className={`w-12 h-12 bg-gradient-to-br ${color} rounded-xl flex items-center justify-center shadow-lg`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-3">
        {quickActions.map(({ label, icon: Icon, color }) => (
          <Button key={label} variant="secondary" className={color}>
            <Icon size={18} className="mr-2" />
            {label}
          </Button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FileText size={20} className="text-blue-600" />
            最近报名
          </h2>
          <div className="space-y-3">
            {recentEnrollments.length === 0 ? (
              <p className="text-gray-400 text-center py-8">暂无报名记录</p>
            ) : (
              recentEnrollments.map((enrollment) => (
                <div key={enrollment.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <GraduationCap size={20} className="text-blue-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{enrollment.student?.name}</p>
                      <p className="text-sm text-gray-500">{enrollment.course?.title}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={enrollment.status === 'approved' ? 'success' : 'warning'}>
                      {enrollment.status === 'approved' ? '已通过' : '待审核'}
                    </Badge>
                    <p className="text-xs text-gray-400 mt-1">{formatDate(enrollment.enrolledAt, 'MM-DD HH:mm')}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-green-600" />
            课程状态分布
          </h2>
          <div className="space-y-4">
            {statusDistribution.map(({ status, count, percentage }) => (
              <div key={status}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">{statusLabels[status]}</span>
                  <span className="text-sm text-gray-500">{count} 门 ({percentage.toFixed(1)}%)</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${statusColors[status]} rounded-full transition-all duration-500 ease-out`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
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
