import { useState, useEffect } from 'react';
import { Search, Filter, BookOpen, Users, Calendar, CheckCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { coursesApi } from '@/api/courses';
import { enrollmentsApi } from '@/api/enrollments';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate } from '@/utils/formatters';
import { validateFutureDate } from '@/utils/validation';
import type { CourseWithDetails, CourseStatus } from '@/types';

const statusVariants: Record<CourseStatus, 'default' | 'success' | 'info'> = {
  draft: 'default',
  published: 'success',
  completed: 'info',
};

const statusLabels: Record<CourseStatus, string> = {
  draft: '草稿',
  published: '报名中',
  completed: '已结束',
};

export default function CourseBrowse() {
  const { user } = useAuthStore();
  const [courses, setCourses] = useState<CourseWithDetails[]>([]);
  const [myEnrollments, setMyEnrollments] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CourseStatus | 'all'>('all');
  const [instructorFilter, setInstructorFilter] = useState<number | 'all'>('all');
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<CourseWithDetails | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [coursesRes, enrollmentsRes] = await Promise.all([
        coursesApi.getCourses(),
        enrollmentsApi.getEnrollments(),
      ]);
      if (coursesRes.success && coursesRes.data) {
        setCourses(coursesRes.data.filter(c => c.status !== 'draft'));
      }
      if (enrollmentsRes.success && enrollmentsRes.data) {
        const mine = enrollmentsRes.data
          .filter(e => e.studentId === user?.id)
          .map(e => e.courseId);
        setMyEnrollments(mine);
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const instructors = [...new Map(courses.map(c => [c.instructorId, c.instructor])).values()];

  const filteredCourses = courses.filter(c => {
    const matchSearch = c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.instructor?.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = statusFilter === 'all' || c.status === statusFilter;
    const matchInstructor = instructorFilter === 'all' || c.instructorId === instructorFilter;
    return matchSearch && matchStatus && matchInstructor;
  });

  const openDetail = (course: CourseWithDetails) => {
    setSelectedCourse(course);
    setDetailModalOpen(true);
  };

  const handleEnroll = async () => {
    if (!selectedCourse) return;

    if (!validateFutureDate(selectedCourse.enrollmentDeadline)) {
      setToast({ isOpen: true, message: '报名已截止', type: 'error' });
      return;
    }

    if (myEnrollments.includes(selectedCourse.id)) {
      setToast({ isOpen: true, message: '您已报名该课程', type: 'warning' });
      return;
    }

    setIsEnrolling(true);
    try {
      const res = await enrollmentsApi.enroll({ courseId: selectedCourse.id });
      if (res.success) {
        setMyEnrollments([...myEnrollments, selectedCourse.id]);
        setToast({ isOpen: true, message: '报名成功！', type: 'success' });
        setDetailModalOpen(false);
      } else {
        setToast({ isOpen: true, message: res.error || '报名失败', type: 'error' });
      }
    } catch {
      setToast({ isOpen: true, message: '报名失败', type: 'error' });
    } finally {
      setIsEnrolling(false);
    }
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
          <h1 className="text-2xl font-bold text-gray-900">课程浏览</h1>
          <p className="text-gray-500 mt-1">浏览并报名感兴趣的课程</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="搜索课程或讲师..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CourseStatus | 'all')}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部状态</option>
            <option value="published">报名中</option>
            <option value="completed">已结束</option>
          </select>
          <select
            value={instructorFilter}
            onChange={(e) => setInstructorFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部讲师</option>
            {instructors.map(ins => (
              <option key={ins?.id} value={ins?.id}>{ins?.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCourses.length === 0 ? (
          <div className="col-span-full text-center py-16 text-gray-400">
            <BookOpen size={48} className="mx-auto mb-4 opacity-50" />
            <p>暂无符合条件的课程</p>
          </div>
        ) : (
          filteredCourses.map((course, index) => (
            <div
              key={course.id}
              className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 animate-in slide-in-from-bottom-4 cursor-pointer"
              style={{ animationDelay: `${index * 50}ms` }}
              onClick={() => openDetail(course)}
            >
              <div className="h-40 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <BookOpen size={48} className="text-white" />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-gray-900 line-clamp-1">{course.title}</h3>
                  <Badge variant={statusVariants[course.status]}>
                    {statusLabels[course.status]}
                  </Badge>
                </div>
                <p className="text-sm text-gray-500 line-clamp-2 mb-4">{course.description}</p>
                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <Users size={14} />
                    <span>讲师: {course.instructor?.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} />
                    <span>{formatDate(course.startDate)} - {formatDate(course.endDate)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users size={14} />
                    <span>报名人数: {course.enrollmentsCount || 0}/{course.maxStudents}</span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100">
                  {myEnrollments.includes(course.id) ? (
                    <Button variant="secondary" className="w-full" disabled>
                      <CheckCircle size={16} className="mr-2" />已报名
                    </Button>
                  ) : !validateFutureDate(course.enrollmentDeadline) ? (
                    <Button variant="secondary" className="w-full" disabled>
                      <Clock size={16} className="mr-2" />报名已截止
                    </Button>
                  ) : (
                    <Button className="w-full">立即报名</Button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Modal
        isOpen={detailModalOpen}
        onClose={() => setDetailModalOpen(false)}
        title="课程详情"
        size="lg"
        footer={selectedCourse && (
          <>
            <Button variant="secondary" onClick={() => setDetailModalOpen(false)}>关闭</Button>
            {myEnrollments.includes(selectedCourse.id) ? (
              <Button variant="success" disabled>
                <CheckCircle size={16} className="mr-2" />已报名
              </Button>
            ) : !validateFutureDate(selectedCourse.enrollmentDeadline) ? (
              <Button variant="secondary" disabled>
                <Clock size={16} className="mr-2" />报名已截止
              </Button>
            ) : (
              <Button onClick={handleEnroll} isLoading={isEnrolling}>
                立即报名
              </Button>
            )}
          </>
        )}
      >
        {selectedCourse && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">{selectedCourse.title}</h2>
              <div className="flex items-center gap-3 mb-4">
                <Badge variant={statusVariants[selectedCourse.status]}>
                  {statusLabels[selectedCourse.status]}
                </Badge>
                <span className="text-sm text-gray-500">讲师: {selectedCourse.instructor?.name}</span>
              </div>
              <p className="text-gray-600">{selectedCourse.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">开始日期</p>
                <p className="font-semibold text-gray-900 mt-1">{formatDate(selectedCourse.startDate)}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">结束日期</p>
                <p className="font-semibold text-gray-900 mt-1">{formatDate(selectedCourse.endDate)}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">报名截止</p>
                <p className="font-semibold text-gray-900 mt-1">{formatDate(selectedCourse.enrollmentDeadline)}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">剩余名额</p>
                <p className="font-semibold text-gray-900 mt-1">
                  {selectedCourse.maxStudents - (selectedCourse.enrollmentsCount || 0)} / {selectedCourse.maxStudents}
                </p>
              </div>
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
