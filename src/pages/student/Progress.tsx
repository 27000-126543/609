import { useState, useEffect } from 'react';
import { BookOpen, Award, Clock, CheckCircle2, Circle, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { enrollmentsApi } from '@/api/enrollments';
import { assignmentsApi } from '@/api/assignments';
import { gradesApi } from '@/api/grades';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate, getGradeColor, getGradeLevel } from '@/utils/formatters';
import type { EnrollmentWithDetails, AssignmentWithDetails, GradeWithDetails } from '@/types';

export default function Progress() {
  const { user } = useAuthStore();
  const [myCourses, setMyCourses] = useState<EnrollmentWithDetails[]>([]);
  const [assignments, setAssignments] = useState<AssignmentWithDetails[]>([]);
  const [grades, setGrades] = useState<GradeWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [enrollmentsRes, assignmentsRes, gradesRes] = await Promise.all([
        enrollmentsApi.getEnrollments(),
        assignmentsApi.getAssignments(),
        gradesApi.getGrades(user?.id),
      ]);

      if (enrollmentsRes.success && enrollmentsRes.data) {
        const mine = enrollmentsRes.data.filter(e => e.studentId === user?.id);
        setMyCourses(mine);
      }
      if (assignmentsRes.success && assignmentsRes.data) {
        setAssignments(assignmentsRes.data);
      }
      if (gradesRes.success && gradesRes.data) {
        setGrades(gradesRes.data);
      }
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const timelineItems = [
    ...grades.map(g => ({
      id: `grade-${g.id}`,
      date: g.createdAt,
      type: 'grade' as const,
      title: g.course?.title || '',
      description: `成绩: ${g.score}分 (${getGradeLevel(g.score)})`,
      score: g.score,
    })),
    ...myCourses.map(e => ({
      id: `enroll-${e.id}`,
      date: e.enrolledAt,
      type: 'enrollment' as const,
      title: e.course?.title || '',
      description: `报名课程`,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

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
          <h1 className="text-2xl font-bold text-gray-900">学习进度</h1>
          <p className="text-gray-500 mt-1">查看您的学习记录和成绩</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <BookOpen size={20} className="text-blue-600" />
              课程进度
            </h2>
            <div className="space-y-4">
              {myCourses.length === 0 ? (
                <p className="text-gray-400 text-center py-8">暂无报名课程</p>
              ) : (
                myCourses.map((enrollment, index) => {
                  const courseAssignments = assignments.filter(a => a.courseId === enrollment.courseId);
                  const submittedCount = courseAssignments.filter(a => 
                    a.submissions?.some(s => s.studentId === user?.id)
                  ).length;
                  const progress = courseAssignments.length > 0 
                    ? Math.round((submittedCount / courseAssignments.length) * 100) 
                    : 0;

                  return (
                    <div key={enrollment.id} className="animate-in slide-in-from-left-4" style={{ animationDelay: `${index * 50}ms` }}>
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h3 className="font-medium text-gray-900">{enrollment.course?.title}</h3>
                          <p className="text-sm text-gray-500">{enrollment.course?.instructor?.name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-blue-600">{progress}%</p>
                          <p className="text-xs text-gray-400">{submittedCount}/{courseAssignments.length} 作业</p>
                        </div>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full transition-all duration-500"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock size={20} className="text-orange-600" />
              作业提交状态
            </h2>
            <div className="space-y-3">
              {myCourses.map((enrollment) => {
                const courseAssignments = assignments.filter(a => a.courseId === enrollment.courseId);
                if (courseAssignments.length === 0) return null;

                return (
                  <div key={enrollment.id} className="p-3 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-2">{enrollment.course?.title}</h3>
                    <div className="space-y-2">
                      {courseAssignments.map((assignment) => {
                        const submitted = assignment.submissions?.some(s => s.studentId === user?.id);
                        const submission = assignment.submissions?.find(s => s.studentId === user?.id);
                        return (
                          <div key={assignment.id} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              {submitted ? (
                                <CheckCircle2 size={16} className="text-green-500" />
                              ) : (
                                <Circle size={16} className="text-gray-300" />
                              )}
                              <span className={submitted ? 'text-gray-900' : 'text-gray-500'}>
                                {assignment.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {submission?.score !== undefined && (
                                <Badge variant={submission.score >= 60 ? 'success' : 'warning'}>
                                  {submission.score}分
                                </Badge>
                              )}
                              {submitted && submission?.score === undefined && (
                                <Badge variant="warning">待批阅</Badge>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Award size={20} className="text-yellow-600" />
              成绩列表
            </h2>
            <div className="space-y-3">
              {grades.length === 0 ? (
                <p className="text-gray-400 text-center py-8 text-sm">暂无成绩记录</p>
              ) : (
                grades.map((grade) => (
                  <div key={grade.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-sm text-gray-900">{grade.course?.title}</p>
                      <p className="text-xs text-gray-500">{formatDate(grade.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-xl font-bold ${getGradeColor(grade.score)}`}>{grade.score}</p>
                      <p className={`text-xs ${getGradeColor(grade.score)}`}>{getGradeLevel(grade.score)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp size={20} className="text-green-600" />
              学习时间线
            </h2>
            <div className="relative">
              {timelineItems.length === 0 ? (
                <p className="text-gray-400 text-center py-8 text-sm">暂无学习记录</p>
              ) : (
                <div className="space-y-4">
                  {timelineItems.map((item, index) => (
                    <div key={item.id} className="relative flex gap-4 animate-in slide-in-from-right-4" style={{ animationDelay: `${index * 50}ms` }}>
                      <div className="flex flex-col items-center">
                        <div className={`w-3 h-3 rounded-full ${
                          item.type === 'grade' ? 'bg-yellow-500' : 'bg-blue-500'
                        }`} />
                        {index < timelineItems.length - 1 && (
                          <div className="w-0.5 h-full bg-gray-200 mt-1" />
                        )}
                      </div>
                      <div className="flex-1 pb-4">
                        <p className="font-medium text-sm text-gray-900">{item.title}</p>
                        <p className="text-xs text-gray-500">{item.description}</p>
                        {item.type === 'grade' && (
                          <p className={`text-sm font-bold ${getGradeColor(item.score)}`}>
                            {item.score}分
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">{formatDate(item.date, 'MM-DD HH:mm')}</p>
                      </div>
                    </div>
                  ))}
                </div>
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
