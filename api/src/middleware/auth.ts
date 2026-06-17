import { Request, Response, NextFunction } from 'express';
import type { User, UserRole } from '../../../shared/types.js';

declare module 'express-session' {
  interface SessionData {
    user?: User;
  }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.session.user) {
    res.status(401).json({ success: false, error: '未登录或登录已过期' });
    return;
  }
  next();
};

export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.session.user) {
      res.status(401).json({ success: false, error: '未登录或登录已过期' });
      return;
    }
    if (!roles.includes(req.session.user.role)) {
      res.status(403).json({ success: false, error: '权限不足' });
      return;
    }
    next();
  };
};

export const getCurrentUser = (req: Request): User | undefined => {
  return req.session.user;
};
