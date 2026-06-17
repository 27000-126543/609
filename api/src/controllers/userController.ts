import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { dbService } from '../models/Database.js';
import { validateRequired, validateEmail } from '../utils/validation.js';
import type { User, UserWithPassword, UserRole, ApiResponse } from '../../../shared/types.js';

export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { role } = req.query;

    let users = data.users;

    if (role && typeof role === 'string') {
      const validRoles: UserRole[] = ['admin', 'instructor', 'student'];
      if (!validRoles.includes(role as UserRole)) {
        res.status(400).json({ success: false, error: '无效的角色类型' } as ApiResponse);
        return;
      }
      users = users.filter(u => u.role === role);
    }

    const usersWithoutPassword: User[] = users.map(({ passwordHash: _, ...user }) => user);

    res.json({
      success: true,
      data: usersWithoutPassword,
    } as ApiResponse<User[]>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取用户列表失败' } as ApiResponse);
  }
};

export const createUser = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { username, name, password, role, email } = req.body as Partial<UserWithPassword> & { password?: string };

    const validation = validateRequired({ username, name, password, role }, ['username', 'name', 'password', 'role']);
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const validRoles: UserRole[] = ['admin', 'instructor', 'student'];
    if (!validRoles.includes(role as UserRole)) {
      res.status(400).json({ success: false, error: '无效的角色类型' } as ApiResponse);
      return;
    }

    const existingUser = data.users.find(u => u.username === username);
    if (existingUser) {
      res.status(400).json({ success: false, error: '用户名已存在' } as ApiResponse);
      return;
    }

    if (email) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        res.status(400).json({ success: false, error: emailValidation.error } as ApiResponse);
        return;
      }
    }

    const passwordHash = bcrypt.hashSync(password as string, 10);

    const newUser: UserWithPassword = {
      id: dbService.getNextId(data.users),
      username: username as string,
      name: name as string,
      role: role as UserRole,
      passwordHash,
      email,
      createdAt: new Date().toISOString(),
    };

    data.users.push(newUser);
    await dbService.save();

    const { passwordHash: _, ...user } = newUser;

    res.status(201).json({
      success: true,
      data: user,
      message: '用户创建成功',
    } as ApiResponse<User>);
  } catch (error) {
    res.status(500).json({ success: false, error: '创建用户失败' } as ApiResponse);
  }
};

export const updateUser = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;
    const { name, password, role, email } = req.body as Partial<UserWithPassword> & { password?: string };

    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
      res.status(400).json({ success: false, error: '无效的用户ID' } as ApiResponse);
      return;
    }

    const userIndex = data.users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      res.status(404).json({ success: false, error: '用户不存在' } as ApiResponse);
      return;
    }

    if (role) {
      const validRoles: UserRole[] = ['admin', 'instructor', 'student'];
      if (!validRoles.includes(role as UserRole)) {
        res.status(400).json({ success: false, error: '无效的角色类型' } as ApiResponse);
        return;
      }
    }

    if (email) {
      const emailValidation = validateEmail(email);
      if (!emailValidation.valid) {
        res.status(400).json({ success: false, error: emailValidation.error } as ApiResponse);
        return;
      }
    }

    const updatedUser: UserWithPassword = { ...data.users[userIndex] };

    if (name) updatedUser.name = name;
    if (role) updatedUser.role = role as UserRole;
    if (email !== undefined) updatedUser.email = email;
    if (password) {
      updatedUser.passwordHash = bcrypt.hashSync(password, 10);
    }

    data.users[userIndex] = updatedUser;
    await dbService.save();

    const { passwordHash: _, ...user } = updatedUser;

    res.json({
      success: true,
      data: user,
      message: '用户更新成功',
    } as ApiResponse<User>);
  } catch (error) {
    res.status(500).json({ success: false, error: '更新用户失败' } as ApiResponse);
  }
};

export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;

    const userId = parseInt(id, 10);
    if (Number.isNaN(userId)) {
      res.status(400).json({ success: false, error: '无效的用户ID' } as ApiResponse);
      return;
    }

    const userIndex = data.users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      res.status(404).json({ success: false, error: '用户不存在' } as ApiResponse);
      return;
    }

    if (req.session.user && req.session.user.id === userId) {
      res.status(400).json({ success: false, error: '不能删除当前登录用户' } as ApiResponse);
      return;
    }

    data.users.splice(userIndex, 1);
    await dbService.save();

    res.json({
      success: true,
      message: '用户删除成功',
    } as ApiResponse);
  } catch (error) {
    res.status(500).json({ success: false, error: '删除用户失败' } as ApiResponse);
  }
};
