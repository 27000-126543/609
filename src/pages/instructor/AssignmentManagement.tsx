import { useState, useEffect } from 'react';
import { Plus, Calendar, Users, Clock, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { assignmentsApi, CreateAssignmentData, GradeAssignmentData } from '@/api/assignments';
import { coursesApi } from '@/api/courses';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate } from '@/utils/formatters';
import { validateRequiredWithMessage, validateScoreWithMessage } from '@/utils/validation';
import type { AssignmentWithDetails, AssignmentSubmission, CourseWithDetails } from '@/types';

export default function AssignmentManagement() {
  const { user } = useAuthStore();
  const [courses, setCourses] = useState<CourseWithDetails[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | 'all'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [gradingPanelOpen, setGradingPanelOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<AssignmentWithDetails | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<AssignmentSubmission | null>(null);
  const [formData, setFormData] = useState<CreateAssignmentData>({
    courseId: 0,
    title: '',
    description: '',
    deadline: '',
  });
  const [gradeData, setGradeData] = useState<GradeAssignmentData>({
    score: 0,
    feedback: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [coursesRes, assignmentsRes] = await Promise.all([
        coursesApi.getCourses(),
        assignmentsApi.getAssignments(),
      ]);
      if (coursesRes.success && coursesRes.data) {
        const myCourses = coursesRes.data.filter(c => c.instructorId === user?.id);
        setCourses(myCourses);
        if (myCourses.length > 0) {
          setFormData(prev => ({ ...prev, courseId: myCourses[0].id }));
        }
      }
      if (assignmentsRes.success && assignmentsRes.data) {
        setAssignments(assignmentsRes.data);
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAssignments = selectedCourseId === 'all'
    ? assignments
    : assignments.filter(a => a.courseId === selectedCourseId);

  const openCreateModal = () => {
    setErrors({});
    setCreateModalOpen(true);
  };

  const openGradingPanel = (assignment: AssignmentWithDetails) => {
    setSelectedAssignment(assignment);
    setSelectedSubmission(assignment.submissions?.[0] || null);
    setGradeData({ score: 0, feedback: '' });
    setGradingPanelOpen(true);
  };

  const validateCreateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const titleResult = validateRequiredWithMessage(formData.title, '作业标题');
    const descResult = validateRequiredWithMessage(formData.description, '作业描述');

    if (!titleResult.valid) newErrors.title = titleResult.message;
    if (!descResult.valid) newErrors.description = descResult.message;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateAssignment = async () => {
    if (!validateCreateForm()) return;
    setIsSubmitting(true);
    try {
      const res = await assignmentsApi.createAssignment(formData);
      if (res.success) {
        setToast({ isOpen: true, message: '作业已发布', type: 'success' });
        setCreateModalOpen(false);
        loadData();
      }
    } catch {
      setToast({ isOpen: true, message: '创建失败', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGradeSubmission = async () => {
    if (!selectedSubmission) return;
    const scoreResult = validateScoreWithMessage(gradeData.score);
    if (!scoreResult.valid) {
      setErrors({ score: scoreResult.message });
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await assignmentsApi.gradeAssignment(selectedSubmission.id, gradeData);
      if (res.success) {
        setToast({ isOpen: true, message: '批阅完成', type: 'success' });
        loadData();
        setErrors({});
      }
    } catch {
      setToast({ isOpen: true, message: '批阅失败', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns = [
    { key: 'title', header: '作业标题', render: (row: AssignmentWithDetails) => (
      <div className="font-medium text-gray-900">{row.title}</div>
    )},
    { key: 'deadline', header: '截止日期', render: (row: AssignmentWithDetails) => (
      <span className="flex items-center gap-1">
        <Calendar size={14} className="text-gray-400" />
        {row.deadline ? formatDate(row.deadline) : '-'}
      </span>
    )},
    { key: 'submissionsCount', header: '已提交', render: (row: AssignmentWithDetails) => (
      <span className="flex items-center gap-1">
        <Users size={14} className="text-gray-400" />
        {row.submissionsCount || 0}
      </span>
    )},
    { key: 'ungradedCount', header: '待批阅', render: (row: AssignmentWithDetails) => (
      <Badge variant={row.ungradedCount ? 'warning' : 'success'}>
        <Clock size={12} className="mr-1" />
        {row.ungradedCount || 0}
      </Badge>
    )},
    { key: 'actions', header: '操作', render: (row: AssignmentWithDetails) => (
      <Button size="sm" variant="primary" onClick={() => openGradingPanel(row)}>
        <CheckCircle size={14} className="mr-1" />批阅
      </Button>
    )},
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">作业管理</h1>
          <p className="text-gray-500 mt-1">管理和批阅课程作业</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus size={18} className="mr-2" />布置作业
        </Button>
      </div>

      <div className="flex gap-4 items-center">
        <div className="w-48">
          <label className="block text-sm font-medium text-gray-700 mb-1">选择课程</label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">全部课程</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <Table<AssignmentWithDetails>
          columns={columns}
          data={filteredAssignments}
          rowKey="id"
          loading={isLoading}
          emptyText="暂无作业"
        />
      </div>

      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="布置新作业"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateModalOpen(false)}>取消</Button>
            <Button onClick={handleCreateAssignment} isLoading={isSubmitting}>发布</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">所属课程</label>
            <select
              value={formData.courseId}
              onChange={(e) => setFormData({ ...formData, courseId: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
          </div>
          <Input
            label="作业标题"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            error={errors.title}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">作业描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.description ? 'border-red-300 bg-red-50' : 'border-gray-300'
              }`}
              rows={4}
            />
            {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
          </div>
          <Input
            label="截止日期"
            type="datetime-local"
            value={formData.deadline}
            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
          />
        </div>
      </Modal>

      <Modal
        isOpen={gradingPanelOpen}
        onClose={() => setGradingPanelOpen(false)}
        title={`批阅作业 - ${selectedAssignment?.title}`}
        size="xl"
      >
        <div className="grid grid-cols-2 gap-6 min-h-[400px]">
          <div className="border-r border-gray-200 pr-4">
            <h3 className="font-semibold text-gray-900 mb-4">提交列表</h3>
            <div className="space-y-2">
              {selectedAssignment?.submissions?.map((submission) => (
                <div
                  key={submission.id}
                  onClick={() => {
                    setSelectedSubmission(submission);
                    setGradeData({ score: submission.score || 0, feedback: submission.feedback || '' });
                    setErrors({});
                  }}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    selectedSubmission?.id === submission.id
                      ? 'bg-blue-50 border border-blue-200'
                      : 'bg-gray-50 hover:bg-gray-100 border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{submission.content.slice(0, 20)}...</span>
                    {submission.score !== undefined ? (
                      <Badge variant="success">已批阅 {submission.score}分</Badge>
                    ) : (
                      <Badge variant="warning">待批阅</Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{formatDate(submission.submittedAt, 'MM-DD HH:mm')}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            {selectedSubmission ? (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">作业内容</h3>
                  <div className="p-4 bg-gray-50 rounded-lg text-sm whitespace-pre-wrap">
                    {selectedSubmission.content}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">分数 (0-100)</label>
                  <div className="flex items-center gap-4">
                    <Input
                      type="number"
                      value={gradeData.score}
                      onChange={(e) => setGradeData({ ...gradeData, score: Number(e.target.value) })}
                      error={errors.score}
                      min={0}
                      max={100}
                      className="w-24"
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={gradeData.score}
                      onChange={(e) => setGradeData({ ...gradeData, score: Number(e.target.value) })}
                      className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="text-sm font-medium text-gray-600 w-10">{gradeData.score}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">反馈</label>
                  <textarea
                    value={gradeData.feedback}
                    onChange={(e) => setGradeData({ ...gradeData, feedback: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="请输入对学生的反馈..."
                  />
                </div>

                <Button onClick={handleGradeSubmission} isLoading={isSubmitting} className="w-full">
                  <CheckCircle size={18} className="mr-2" />
                  提交批阅
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                请选择一个提交进行批阅
              </div>
            )}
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
