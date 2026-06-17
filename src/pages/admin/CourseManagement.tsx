import { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Trash2, Upload, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { coursesApi, CreateCourseData } from '@/api/courses';
import { usersApi } from '@/api/users';
import { formatDate } from '@/utils/formatters';
import { validateRequiredWithMessage, validateDateRange } from '@/utils/validation';
import type { CourseWithDetails, User, CourseStatus } from '@/types';

const statusVariants: Record<CourseStatus, 'default' | 'success' | 'info'> = {
  draft: 'default',
  published: 'success',
  completed: 'info',
};

const statusLabels: Record<CourseStatus, string> = {
  draft: '草稿',
  published: '已发布',
  completed: '已完成',
};

export default function CourseManagement() {
  const [courses, setCourses] = useState<CourseWithDetails[]>([]);
  const [instructors, setInstructors] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseWithDetails | null>(null);
  const [formData, setFormData] = useState<CreateCourseData>({
    title: '',
    description: '',
    instructorId: 0,
    startDate: '',
    endDate: '',
    enrollmentDeadline: '',
    maxStudents: 30,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });
  const pageSize = 10;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [coursesRes, instructorsRes] = await Promise.all([
        coursesApi.getCourses(),
        usersApi.getUsers('instructor'),
      ]);
      if (coursesRes.success && coursesRes.data) setCourses(coursesRes.data);
      if (instructorsRes.success && instructorsRes.data) setInstructors(instructorsRes.data);
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCourses = courses.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.instructor?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const paginatedCourses = filteredCourses.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(filteredCourses.length / pageSize);

  const openModal = (course?: CourseWithDetails) => {
    if (course) {
      setEditingCourse(course);
      setFormData({
        title: course.title,
        description: course.description,
        instructorId: course.instructorId,
        startDate: course.startDate,
        endDate: course.endDate,
        enrollmentDeadline: course.enrollmentDeadline,
        maxStudents: course.maxStudents,
      });
    } else {
      setEditingCourse(null);
      setFormData({
        title: '',
        description: '',
        instructorId: instructors[0]?.id || 0,
        startDate: '',
        endDate: '',
        enrollmentDeadline: '',
        maxStudents: 30,
      });
    }
    setErrors({});
    setModalOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const titleResult = validateRequiredWithMessage(formData.title, '课程标题');
    const descResult = validateRequiredWithMessage(formData.description, '课程描述');
    const startResult = validateRequiredWithMessage(formData.startDate, '开始日期');
    const endResult = validateRequiredWithMessage(formData.endDate, '结束日期');
    const deadlineResult = validateRequiredWithMessage(formData.enrollmentDeadline, '报名截止日期');

    if (!titleResult.valid) newErrors.title = titleResult.message;
    if (!descResult.valid) newErrors.description = descResult.message;
    if (!startResult.valid) newErrors.startDate = startResult.message;
    if (!endResult.valid) newErrors.endDate = endResult.message;
    if (!deadlineResult.valid) newErrors.enrollmentDeadline = deadlineResult.message;
    if (formData.startDate && formData.endDate && !validateDateRange(formData.startDate, formData.endDate)) {
      newErrors.endDate = '结束日期必须晚于开始日期';
    }
    if (formData.maxStudents < 1) newErrors.maxStudents = '最大人数必须大于0';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const res = editingCourse
        ? await coursesApi.updateCourse(editingCourse.id, formData)
        : await coursesApi.createCourse(formData);
      if (res.success) {
        setToast({ isOpen: true, message: editingCourse ? '课程已更新' : '课程已创建', type: 'success' });
        setModalOpen(false);
        loadData();
      } else {
        setToast({ isOpen: true, message: res.error || '操作失败', type: 'error' });
      }
    } catch {
      setToast({ isOpen: true, message: '操作失败', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePublish = async (course: CourseWithDetails) => {
    try {
      const res = await coursesApi.publishCourse(course.id);
      if (res.success) {
        setToast({ isOpen: true, message: '课程已发布', type: 'success' });
        loadData();
      }
    } catch {
      setToast({ isOpen: true, message: '发布失败', type: 'error' });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这门课程吗？')) return;
    try {
      const res = await coursesApi.deleteCourse(id);
      if (res.success) {
        setToast({ isOpen: true, message: '课程已删除', type: 'success' });
        loadData();
      }
    } catch {
      setToast({ isOpen: true, message: '删除失败', type: 'error' });
    }
  };

  const columns = [
    { key: 'title', header: '课程标题', render: (row: CourseWithDetails) => (
      <div className="font-medium text-gray-900">{row.title}</div>
    )},
    { key: 'instructor', header: '讲师', render: (row: CourseWithDetails) => row.instructor?.name },
    { key: 'startDate', header: '开始日期', render: (row: CourseWithDetails) => formatDate(row.startDate) },
    { key: 'status', header: '状态', render: (row: CourseWithDetails) => (
      <Badge variant={statusVariants[row.status]}>{statusLabels[row.status]}</Badge>
    )},
    { key: 'enrollmentsCount', header: '报名人数', render: (row: CourseWithDetails) => (
      <span>{row.enrollmentsCount || 0}/{row.maxStudents}</span>
    )},
    { key: 'actions', header: '操作', render: (row: CourseWithDetails) => (
      <div className="flex gap-1">
        {row.status === 'draft' && (
          <Button size="sm" variant="success" onClick={() => handlePublish(row)}>
            <Upload size={14} className="mr-1" />发布
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => openModal(row)}>
          <Edit2 size={14} />
        </Button>
        <Button size="sm" variant="danger" onClick={() => handleDelete(row.id)}>
          <Trash2 size={14} />
        </Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">课程管理</h1>
          <p className="text-gray-500 mt-1">管理平台所有课程</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="mr-2" />新建课程
        </Button>
      </div>

      <div className="flex gap-4 items-center">
        <div className="flex-1 max-w-md relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="搜索课程标题或讲师..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <Table<CourseWithDetails>
          columns={columns}
          data={paginatedCourses}
          rowKey="id"
          loading={isLoading}
          emptyText="暂无课程"
        />
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">
              共 {filteredCourses.length} 条记录，第 {currentPage}/{totalPages} 页
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => p - 1)}
              >
                <ChevronLeft size={16} />上一页
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => p + 1)}
              >
                下一页<ChevronRight size={16} />
              </Button>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCourse ? '编辑课程' : '新建课程'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              {editingCourse ? '保存' : '创建'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="课程标题"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            error={errors.title}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">课程描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.description ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              rows={3}
            />
            {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">讲师</label>
            <select
              value={formData.instructorId}
              onChange={(e) => setFormData({ ...formData, instructorId: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {instructors.map(ins => (
                <option key={ins.id} value={ins.id}>{ins.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="开始日期"
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              error={errors.startDate}
            />
            <Input
              label="结束日期"
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              error={errors.endDate}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="报名截止日期"
              type="date"
              value={formData.enrollmentDeadline}
              onChange={(e) => setFormData({ ...formData, enrollmentDeadline: e.target.value })}
              error={errors.enrollmentDeadline}
            />
            <Input
              label="最大人数"
              type="number"
              value={formData.maxStudents}
              onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
              error={errors.maxStudents}
            />
          </div>
        </div>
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
