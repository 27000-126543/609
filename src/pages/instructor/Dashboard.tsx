import { useState, useEffect } from 'react';
import { BookOpen, Clock, FileCheck, Users, TrendingUp, Award } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { coursesApi } from '@/api/courses';
import { assignmentsApi } from '@/api/assignments';
import { gradesApi } from '@/api/grades';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate, getGradeColor } from '@/utils/formatters';
import type { CourseWithDetails, AssignmentWithDetails, GradeWithDetails } from '@/types';

const statusLabels: Record<string, string> = {
  draft: '草稿',
  published: '进行中',
  completed: '已完成',
};

export default function InstructorDashboard() {
  const { user } = useAuthStore();
  const [courses, setCourses] = useState<CourseWithDetails[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [recentGrades, setRecentGrades] = useState<GradeWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [coursesRes, assignmentsRes, gradesRes] = await Promise.all([
        coursesApi.getCourses(),
        assignmentsApi.getAssignments(),
        gradesApi.getGrades(),
      ]);

      if (coursesRes.success && coursesRes.data) {
        const myCourses = coursesRes.data.filter(c => c.instructorId === user?.id);
        setCourses(myCourses);
      }
      if (assignmentsRes.success && assignmentsRes.data) {
        setAssignments(assignmentsRes.data);
      }
      if (gradesRes.success && gradesRes.data) {
        setRecentGrades(gradesRes.data.slice(0, 5));
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const pendingGradingCount = assignments.reduce((sum, a) => sum + (a.ungradedCount || 0), 0);
  const myAssignments = assignments.filter(a => courses.some(c => c.id === a.courseId && c.instructorId === user?.id));

  const stats = [
    { label: '我的课程', value: courses.length, icon: BookOpen, color: 'from-blue-500 to-blue-600' },
    { label: '进行中', value: courses.filter(c => c.status === 'published').length, icon: Clock, color: 'from-green-500 to-green-600' },
    { label: '待批阅', value: pendingGradingCount, icon: FileCheck, color: 'from-orange-500 to-orange-600' },
    { label: '总学员', value: courses.reduce((sum, c) => sum + (c.enrollmentsCount || 0), 0), icon: Users, color: 'from-purple-500 to-purple-600' },
  ];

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
          <h1 className="text-2xl font-bold text-gray-900">讲师首页</h1>
          <p className="text-gray-500 mt-1">欢迎回来，{user?.name}老师</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BookOpen size={20} className="text-blue-600" />
            我的课程
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.length === 0 ? (
              <p className="text-gray-400 text-center py-8 col-span-2">暂无课程</p>
            ) : (
              courses.map((course) => (
                <div
                  key={course.id}
                  className="p-4 border border-gray-100 rounded-lg hover:border-blue-200 hover:bg-blue-50/50 transition-all cursor-pointer"
                >
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-medium text-gray-900 line-clamp-1">{course.title}</h3>
                    <Badge variant={course.status === 'published' ? 'success' : 'default'}>
                      {statusLabels[course.status]}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-500 mb-3 line-clamp-2">{course.description}</p>
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>{formatDate(course.startDate)} - {formatDate(course.endDate)}</span>
                    <span>{course.enrollmentsCount || 0}/{course.maxStudents} 人</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp size={20} className="text-green-600" />
              最近提交的作业
            </h2>
            <div className="space-y-3">
              {myAssignments.slice(0, 5).map((assignment) => (
                <div key={assignment.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <p className="font-medium text-sm text-gray-900">{assignment.title}</p>
                    {assignment.ungradedCount! > 0 && (
                      <Badge variant="warning">{assignment.ungradedCount} 待批</Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">
                    已提交 {assignment.submissionsCount || 0} 份
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Award size={20} className="text-yellow-600" />
              最近成绩
            </h2>
            <div className="space-y-3">
              {recentGrades.length === 0 ? (
                <p className="text-gray-400 text-center py-4 text-sm">暂无成绩记录</p>
              ) : (
                recentGrades.map((grade) => (
                  <div key={grade.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-sm text-gray-900">{grade.student?.name}</p>
                      <p className="text-xs text-gray-500">{grade.course?.title}</p>
                    </div>
                    <span className={`font-bold text-lg ${getGradeColor(grade.score)}`}>
                      {grade.score}
                    </span>
                  </div>
                ))
              )}
            </div>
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
