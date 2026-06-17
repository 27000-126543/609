import { useState, useEffect } from 'react';
import { BookOpen, Award, Clock, Bell, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { coursesApi } from '@/api/courses';
import { enrollmentsApi } from '@/api/enrollments';
import { gradesApi } from '@/api/grades';
import { useAuthStore } from '@/store/useAuthStore';
import { formatDate, getGradeColor, getGradeLevel } from '@/utils/formatters';
import type { CourseWithDetails, EnrollmentWithDetails, GradeWithDetails } from '@/types';

const statusLabels: Record<string, string> = {
  draft: '草稿',
  published: '进行中',
  completed: '已完成',
};

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const [myCourses, setMyCourses] = useState<EnrollmentWithDetails[]>([]);
  const [recentGrades, setRecentGrades] = useState<GradeWithDetails[]>([]);
  const [upcomingCourses, setUpcomingCourses] = useState<CourseWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [enrollmentsRes, coursesRes, gradesRes] = await Promise.all([
        enrollmentsApi.getEnrollments(),
        coursesApi.getCourses(),
        gradesApi.getGrades(user?.id),
      ]);

      if (enrollmentsRes.success && enrollmentsRes.data) {
        const mine = enrollmentsRes.data.filter(e => e.studentId === user?.id);
        setMyCourses(mine);
      }
      if (coursesRes.success && coursesRes.data) {
        const upcoming = coursesRes.data.filter(c => 
          c.status === 'published' && 
          new Date(c.startDate) > new Date() &&
          !myCourses.some(m => m.courseId === c.id)
        ).slice(0, 3);
        setUpcomingCourses(upcoming);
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

  const completedCourses = myCourses.filter(e => e.course?.status === 'completed').length;
  const totalProgress = myCourses.length > 0 
    ? Math.round((completedCourses / myCourses.length) * 100) 
    : 0;

  const stats = [
    { label: '已报名课程', value: myCourses.length, icon: BookOpen, color: 'from-blue-500 to-blue-600' },
    { label: '已完成课程', value: completedCourses, icon: Award, color: 'from-green-500 to-green-600' },
    { label: '学习中', value: myCourses.filter(e => e.course?.status === 'published').length, icon: Clock, color: 'from-orange-500 to-orange-600' },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  const renderProgressRing = (progress: number) => {
    const radius = 80;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (progress / 100) * circumference;

    return (
      <div className="relative w-48 h-48">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="96"
            cy="96"
            r={radius}
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="12"
          />
          <circle
            cx="96"
            cy="96"
            r={radius}
            fill="none"
            stroke="url(#gradient)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-1000 ease-out"
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-4xl font-bold text-gray-900">{progress}%</span>
          <span className="text-sm text-gray-500">总进度</span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">学员首页</h1>
          <p className="text-gray-500 mt-1">欢迎回来，{user?.name}同学</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col items-center">
          {renderProgressRing(totalProgress)}
        </div>

        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4">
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

          <div className="md:col-span-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-5 border border-blue-100">
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Bell size={18} className="text-blue-600" />
              即将开始的课程
            </h3>
            {upcomingCourses.length === 0 ? (
              <p className="text-sm text-gray-500">暂无即将开始的课程</p>
            ) : (
              <div className="space-y-2">
                {upcomingCourses.map((course) => (
                  <div key={course.id} className="flex items-center justify-between p-3 bg-white/60 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{course.title}</p>
                      <p className="text-sm text-gray-500">{course.instructor?.name} · {formatDate(course.startDate)}</p>
                    </div>
                    <Button size="sm">立即报名</Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BookOpen size={20} className="text-blue-600" />
            已报名课程
          </h2>
          <div className="space-y-3">
            {myCourses.length === 0 ? (
              <p className="text-gray-400 text-center py-8">暂无报名课程</p>
            ) : (
              myCourses.slice(0, 4).map((enrollment) => (
                <div key={enrollment.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                    <BookOpen size={20} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">{enrollment.course?.title}</h3>
                    <p className="text-sm text-gray-500">{enrollment.course?.instructor?.name}</p>
                  </div>
                  <Badge variant={enrollment.course?.status === 'published' ? 'success' : 'info'}>
                    {statusLabels[enrollment.course?.status || 'draft']}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-green-600" />
            最近成绩
          </h2>
          <div className="space-y-3">
            {recentGrades.length === 0 ? (
              <p className="text-gray-400 text-center py-8">暂无成绩记录</p>
            ) : (
              recentGrades.map((grade) => (
                <div key={grade.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{grade.course?.title}</p>
                    <p className="text-sm text-gray-500">{formatDate(grade.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-bold ${getGradeColor(grade.score)}`}>{grade.score}</p>
                    <p className={`text-xs ${getGradeColor(grade.score)}`}>{getGradeLevel(grade.score)}</p>
                  </div>
                </div>
              ))
            )}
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
