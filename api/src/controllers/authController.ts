import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { dbService } from '../models/Database.js';
import { validateRequired } from '../utils/validation.js';
import type { User, LoginRequest, ApiResponse, UserRole } from '../../../shared/types.js';

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { username, password, role } = req.body as LoginRequest;

    const validation = validateRequired({ username, password, role }, ['username', 'password', 'role']);
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const validRoles: UserRole[] = ['admin', 'instructor', 'student'];
    if (!validRoles.includes(role)) {
      res.status(400).json({ success: false, error: '无效的角色类型' } as ApiResponse);
      return;
    }

    const userWithPassword = data.users.find(
      u => u.username === username && u.role === role
    );

    if (!userWithPassword) {
      res.status(401).json({ success: false, error: '用户名或密码错误' } as ApiResponse);
      return;
    }

    const isValidPassword = await bcrypt.compare(password, userWithPassword.passwordHash);
    if (!isValidPassword) {
      res.status(401).json({ success: false, error: '用户名或密码错误' } as ApiResponse);
      return;
    }

    const { passwordHash: _, ...user } = userWithPassword;
    req.session.user = user;

    res.json({
      success: true,
      data: {
        user,
        token: req.sessionID || 'session-token',
      },
      message: '登录成功',
    } as ApiResponse<{ user: User; token: string }>);
  } catch (error) {
    res.status(500).json({ success: false, error: '登录失败' } as ApiResponse);
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    req.session.destroy((err) => {
      if (err) {
        res.status(500).json({ success: false, error: '登出失败' } as ApiResponse);
        return;
      }
      res.clearCookie('connect.sid');
      res.json({ success: true, message: '登出成功' } as ApiResponse);
    });
  } catch (error) {
    res.status(500).json({ success: false, error: '登出失败' } as ApiResponse);
  }
};

export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.session.user) {
      res.status(401).json({ success: false, error: '未登录' } as ApiResponse);
      return;
    }

    res.json({
      success: true,
      data: {
        user: req.session.user,
        token: req.sessionID || 'session-token',
      },
    } as ApiResponse<{ user: User; token: string }>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取用户信息失败' } as ApiResponse);
  }
};
