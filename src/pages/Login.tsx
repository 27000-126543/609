import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Shield, GraduationCap, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Toast } from '@/components/ui/Toast';
import { useAuthStore } from '@/store/useAuthStore';
import { validateRequiredWithMessage } from '@/utils/validation';
import type { UserRole } from '@/types';

const testAccounts = {
  admin: { username: 'admin', password: 'admin123' },
  instructor: { username: 'teacher1', password: 'teacher123' },
  student: { username: 'student1', password: 'student123' },
};

const roleTabs: { role: UserRole; label: string; icon: typeof Shield }[] = [
  { role: 'admin', label: '管理员', icon: Shield },
  { role: 'instructor', label: '讲师', icon: BookOpen },
  { role: 'student', label: '学员', icon: GraduationCap },
];

export default function Login() {
  const navigate = useNavigate();
  const { login, isLoading, error, clearError, user } = useAuthStore();
  const [selectedRole, setSelectedRole] = useState<UserRole>('admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    if (user) {
      const redirectMap: Record<UserRole, string> = {
        admin: '/admin',
        instructor: '/instructor',
        student: '/student',
      };
      navigate(redirectMap[user.role]);
    }
  }, [user, navigate]);

  useEffect(() => {
    setUsername(testAccounts[selectedRole].username);
    setPassword(testAccounts[selectedRole].password);
  }, [selectedRole]);

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};
    const usernameResult = validateRequiredWithMessage(username, '用户名');
    const passwordResult = validateRequiredWithMessage(password, '密码');

    if (!usernameResult.valid) newErrors.username = usernameResult.message;
    if (!passwordResult.valid) newErrors.password = passwordResult.message;

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const success = await login({ username, password, role: selectedRole });
    if (success) {
      setToast({ isOpen: true, message: '登录成功！正在跳转...', type: 'success' });
      const redirectMap: Record<UserRole, string> = {
        admin: '/admin',
        instructor: '/instructor',
        student: '/student',
      };
      setTimeout(() => navigate(redirectMap[selectedRole]), 1000);
    } else {
      setToast({ isOpen: true, message: error || '登录失败，请检查用户名和密码', type: 'error' });
    }
  };

  const fillTestAccount = () => {
    setUsername(testAccounts[selectedRole].username);
    setPassword(testAccounts[selectedRole].password);
    setErrors({});
    clearError();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-purple-600 to-pink-500 flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl overflow-hidden">
          <div className="p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">在线学习平台</h1>
              <p className="text-gray-500 mt-1">欢迎回来，请登录您的账号</p>
            </div>

            <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
              {roleTabs.map(({ role, label, icon: Icon }) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                    selectedRole === role
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Icon size={16} />
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="用户名"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errors.username) setErrors({ ...errors, username: undefined });
                }}
                error={errors.username}
                placeholder="请输入用户名"
                autoComplete="username"
              />

              <Input
                label="密码"
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors({ ...errors, password: undefined });
                }}
                error={errors.password}
                placeholder="请输入密码"
                autoComplete="current-password"
              />

              <Button type="submit" isLoading={isLoading} className="w-full h-11 mt-2">
                <Lock size={18} className="mr-2" />
                登录
              </Button>
            </form>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
              <p className="text-sm text-blue-700 font-medium mb-2 flex items-center gap-2">
                <Shield size={14} />
                测试账号
              </p>
              <p className="text-xs text-blue-600 mb-2">
                用户名: <code className="bg-blue-100 px-1.5 py-0.5 rounded">{testAccounts[selectedRole].username}</code>
                {' | '}
                密码: <code className="bg-blue-100 px-1.5 py-0.5 rounded">{testAccounts[selectedRole].password}</code>
              </p>
              <button
                type="button"
                onClick={fillTestAccount}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium underline"
              >
                点击填充测试账号
              </button>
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
