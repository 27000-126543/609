import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Search, Plus, Edit2, Trash2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Toast } from '@/components/ui/Toast';
import { usersApi, CreateUserData } from '@/api/users';
import { formatDate } from '@/utils/formatters';
import { validateRequiredWithMessage, validateEmailWithMessage } from '@/utils/validation';
import type { User, UserRole } from '@/types';

const roleLabels: Record<UserRole, string> = {
  admin: '管理员',
  instructor: '讲师',
  student: '学员',
};

interface UserManagementProps {
  userRole?: UserRole;
}

export default function UserManagement({ userRole = 'instructor' }: UserManagementProps) {
  const role = userRole;
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<CreateUserData>({
    username: '',
    password: '',
    name: '',
    role: role as UserRole,
    email: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState({ isOpen: false, message: '', type: 'success' as 'success' | 'error' | 'warning' | 'info' });

  useEffect(() => {
    loadData();
  }, [role]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await usersApi.getUsers(role as UserRole);
      if (res.success && res.data) setUsers(res.data);
    } catch {
      setToast({ isOpen: true, message: '加载数据失败', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.email && u.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const openModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '',
        name: user.name,
        role: user.role,
        email: user.email || '',
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        name: '',
        role: role as UserRole,
        email: '',
      });
    }
    setErrors({});
    setModalOpen(true);
  };

  const openDeleteModal = (user: User) => {
    setDeletingUser(user);
    setDeleteModalOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const usernameResult = validateRequiredWithMessage(formData.username, '用户名');
    const nameResult = validateRequiredWithMessage(formData.name, '姓名');
    if (!editingUser) {
      const passwordResult = validateRequiredWithMessage(formData.password, '密码');
      if (!passwordResult.valid) newErrors.password = passwordResult.message;
    }

    if (!usernameResult.valid) newErrors.username = usernameResult.message;
    if (!nameResult.valid) newErrors.name = nameResult.message;
    if (formData.email) {
      const emailResult = validateEmailWithMessage(formData.email);
      if (!emailResult.valid) newErrors.email = emailResult.message;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    setIsSubmitting(true);
    try {
      const submitData = { ...formData };
      if (editingUser && !submitData.password) {
        delete (submitData as Partial<CreateUserData>).password;
      }
      const res = editingUser
        ? await usersApi.updateUser(editingUser.id, submitData)
        : await usersApi.createUser(submitData);
      if (res.success) {
        setToast({ isOpen: true, message: editingUser ? '用户已更新' : '用户已创建', type: 'success' });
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

  const handleDelete = async () => {
    if (!deletingUser) return;
    try {
      const res = await usersApi.deleteUser(deletingUser.id);
      if (res.success) {
        setToast({ isOpen: true, message: '用户已删除', type: 'success' });
        setDeleteModalOpen(false);
        loadData();
      }
    } catch {
      setToast({ isOpen: true, message: '删除失败', type: 'error' });
    }
  };

  const columns = [
    { key: 'name', header: '姓名', render: (row: User) => (
      <div className="font-medium text-gray-900">{row.name}</div>
    )},
    { key: 'username', header: '用户名', render: (row: User) => row.username },
    { key: 'email', header: '邮箱', render: (row: User) => row.email || '-' },
    { key: 'role', header: '角色', render: (row: User) => (
      <Badge variant="secondary">{roleLabels[row.role]}</Badge>
    )},
    { key: 'createdAt', header: '创建时间', render: (row: User) => formatDate(row.createdAt) },
    { key: 'actions', header: '操作', render: (row: User) => (
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" onClick={() => openModal(row)}>
          <Edit2 size={14} />
        </Button>
        <Button size="sm" variant="danger" onClick={() => openDeleteModal(row)}>
          <Trash2 size={14} />
        </Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{roleLabels[role as UserRole]}管理</h1>
          <p className="text-gray-500 mt-1">管理平台{roleLabels[role as UserRole]}账号</p>
        </div>
        <Button onClick={() => openModal()}>
          <UserPlus size={18} className="mr-2" />添加{roleLabels[role as UserRole]}
        </Button>
      </div>

      <div className="flex gap-4 items-center">
        <div className="flex-1 max-w-md">
          <Input
            placeholder="搜索姓名、用户名或邮箱..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <Table<User>
          columns={columns}
          data={filteredUsers}
          rowKey="id"
          loading={isLoading}
          emptyText="暂无用户"
        />
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? '编辑用户' : `添加${roleLabels[role as UserRole]}`}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              {editingUser ? '保存' : '创建'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="用户名"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            error={errors.username}
            disabled={!!editingUser}
          />
          <Input
            label="密码"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            error={errors.password}
            placeholder={editingUser ? '不修改请留空' : '请输入密码'}
          />
          <Input
            label="姓名"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
          />
          <Input
            label="邮箱"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            error={errors.email}
          />
        </div>
      </Modal>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="确认删除"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>取消</Button>
            <Button variant="danger" onClick={handleDelete}>确认删除</Button>
          </>
        }
      >
        <p className="text-gray-600">
          确定要删除用户 <span className="font-semibold text-gray-900">{deletingUser?.name}</span> 吗？此操作不可恢复。
        </p>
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
