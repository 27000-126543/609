import { useState, useEffect } from 'react';
import { BookOpen, PlayCircle, Award, Calendar, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { Table } from '@/components/ui/Table';
import { enrollmentsApi } from '@/api/enrollments';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate } from '@/utils/formatters';
import type { EnrollmentWithDetails, CourseStatus } from '@/types';

const statusVariants: Record<CourseStatus, 'default' | 'success' | 'info'> = {
  draft: 'default',
  published: 'success',
  completed: 'info',
};

const statusLabels: Record<CourseStatus, string> = {
  draft: '未开始',
  published: '进行中',
  completed: '已完成',
};

const enrollmentStatusLabels: Record<string, string> = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
  completed: '已完成',
};

const enrollmentStatusVariants: Record<string, 'warning' | 'success' | 'danger' | 'info'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  completed: 'info',
};

export default function MyCourses() {
  const { user } = useAuthStore();
  const [enrollments, setEnrollments] = useState<EnrollmentWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await enrollmentsApi.getEnrollments();
      if (res.success && res.data) {
        const mine = res.data.filter(e => e.studentId === user?.id);
        setEnrollments(mine);
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const columns = [
    { key: 'course', header: '课程名称', render: (row: EnrollmentWithDetails) => (
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
          <BookOpen size={18} className="text-white" />
        </div>
        <div>
          <p className="font-medium text-gray-900">{row.course?.title}</p>
          <p className="text-sm text-gray-500">{row.course?.instructor?.name}</p>
        </div>
      </div>
    )},
    { key: 'courseStatus', header: '课程状态', render: (row: EnrollmentWithDetails) => (
      <Badge variant={statusVariants[row.course?.status || 'draft']}>
        {statusLabels[row.course?.status || 'draft']}
      </Badge>
    )},
    { key: 'enrollmentStatus', header: '报名状态', render: (row: EnrollmentWithDetails) => (
      <Badge variant={enrollmentStatusVariants[row.status]}>
        {enrollmentStatusLabels[row.status]}
      </Badge>
    )},
    { key: 'startDate', header: '开始日期', render: (row: EnrollmentWithDetails) => (
      <span className="flex items-center gap-1 text-gray-600">
        <Calendar size={14} className="text-gray-400" />
        {formatDate(row.course?.startDate)}
      </span>
    )},
    { key: 'endDate', header: '结束日期', render: (row: EnrollmentWithDetails) => (
      <span className="flex items-center gap-1 text-gray-600">
        <Calendar size={14} className="text-gray-400" />
        {formatDate(row.course?.endDate)}
      </span>
    )},
    { key: 'actions', header: '操作', render: (row: EnrollmentWithDetails) => (
      <div className="flex gap-2">
        {row.status === 'approved' && row.course?.status === 'published' && (
          <Button size="sm" variant="primary">
            <PlayCircle size={14} className="mr-1" />进入学习
          </Button>
        )}
        {row.course?.status === 'completed' && (
          <Button size="sm" variant="success">
            <Award size={14} className="mr-1" />查看成绩
          </Button>
        )}
      </div>
    )},
  ];

  const stats = [
    { label: '已报名课程', value: enrollments.length, icon: BookOpen, color: 'from-blue-500 to-blue-600' },
    { label: '学习中', value: enrollments.filter(e => e.course?.status === 'published' && e.status === 'approved').length, icon: PlayCircle, color: 'from-green-500 to-green-600' },
    { label: '已完成', value: enrollments.filter(e => e.course?.status === 'completed').length, icon: Award, color: 'from-purple-500 to-purple-600' },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">我的课程</h1>
          <p className="text-gray-500 mt-1">查看您已报名的所有课程</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <Table<EnrollmentWithDetails>
          columns={columns}
          data={enrollments}
          rowKey="id"
          loading={isLoading}
          emptyText="暂无报名课程"
        />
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
