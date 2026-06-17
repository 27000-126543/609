import { useState, useEffect } from 'react';
import { BookOpen, FileText, ClipboardList, Eye, Users, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import { Table } from '@/components/ui/Table';
import { coursesApi } from '@/api/courses';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate } from '@/utils/formatters';
import type { CourseWithDetails } from '@/types';

const statusVariants: Record<string, 'default' | 'success' | 'info'> = {
  draft: 'default',
  published: 'success',
  completed: 'info',
};

const statusLabels: Record<string, string> = {
  draft: '草稿',
  published: '进行中',
  completed: '已完成',
};

export default function InstructorCourseManagement() {
  const { user } = useAuthStore();
  const [courses, setCourses] = useState<CourseWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseWithDetails | null>(null);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await coursesApi.getCourses();
      if (res.success && res.data) {
        const myCourses = res.data.filter(c => c.instructorId === user?.id);
        setCourses(myCourses);
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const viewDetails = (course: CourseWithDetails) => {
    setSelectedCourse(course);
    setDetailModalOpen(true);
  };

  const columns = [
    { key: 'title', header: '课程标题', render: (row: CourseWithDetails) => (
      <div className="font-medium text-gray-900">{row.title}</div>
    )},
    { key: 'startDate', header: '开始日期', render: (row: CourseWithDetails) => formatDate(row.startDate) },
    { key: 'endDate', header: '结束日期', render: (row: CourseWithDetails) => formatDate(row.endDate) },
    { key: 'status', header: '状态', render: (row: CourseWithDetails) => (
      <Badge variant={statusVariants[row.status]}>{statusLabels[row.status]}</Badge>
    )},
    { key: 'enrollmentsCount', header: '学员数', render: (row: CourseWithDetails) => (
      <span className="flex items-center gap-1">
        <Users size={14} className="text-gray-400" />
        {row.enrollmentsCount || 0}/{row.maxStudents}
      </span>
    )},
    { key: 'actions', header: '操作', render: (row: CourseWithDetails) => (
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" onClick={() => viewDetails(row)}>
          <Eye size={14} className="mr-1" />详情
        </Button>
        <Button size="sm" variant="secondary">
          <FileText size={14} className="mr-1" />课件
        </Button>
        <Button size="sm" variant="primary">
          <ClipboardList size={14} className="mr-1" />作业
        </Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">我的课程</h1>
          <p className="text-gray-500 mt-1">管理您讲授的所有课程</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <Table<CourseWithDetails>
          columns={columns}
          data={courses}
          rowKey="id"
          loading={isLoading}
          emptyText="暂无课程"
        />
      </div>

      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="课程详情"
        size="lg"
      >
        {selectedCourse && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">{selectedCourse.title}</h2>
              <p className="text-gray-600">{selectedCourse.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <Calendar size={16} /> 开始日期
                </p>
                <p className="font-semibold text-gray-900 mt-1">{formatDate(selectedCourse.startDate)}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <Calendar size={16} /> 结束日期
                </p>
                <p className="font-semibold text-gray-900 mt-1">{formatDate(selectedCourse.endDate)}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500 flex items-center gap-2">
                  <Users size={16} /> 学员人数
                </p>
                <p className="font-semibold text-gray-900 mt-1">
                  {selectedCourse.enrollmentsCount || 0} / {selectedCourse.maxStudents}
                </p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">课程状态</p>
                <Badge variant={statusVariants[selectedCourse.status]} className="mt-1">
                  {statusLabels[selectedCourse.status]}
                </Badge>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <Button className="flex-1">
                <FileText size={18} className="mr-2" />
                管理课件
              </Button>
              <Button variant="secondary" className="flex-1">
                <ClipboardList size={18} className="mr-2" />
                管理作业
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Toast
        type={toast.type}
        message={toast.message}
        isOpen={toast.isOpen}
        onClose={() => setToast({ ...toast, isOpen: false })}
      />
    </div>
  );
}
