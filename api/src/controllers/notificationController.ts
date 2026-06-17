import { Request, Response } from 'express';
import { dbService } from '../models/Database.js';
import type { Notification, ApiResponse } from '../../../shared/types.js';

export const getNotifications = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { userId, isRead } = req.query;

    if (!req.session.user) {
      res.status(401).json({ success: false, error: '未登录' } as ApiResponse);
      return;
    }

    let notifications = data.notifications;

    const targetUserId = userId ? parseInt(userId as string, 10) : req.session.user.id;

    notifications = notifications.filter(n => n.userId === targetUserId);

    if (isRead !== undefined) {
      const readStatus = isRead === 'true';
      notifications = notifications.filter(n => n.isRead === readStatus);
    }

    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({
      success: true,
      data: notifications,
    } as ApiResponse<Notification[]>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取通知列表失败' } as ApiResponse);
  }
};

export const markAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;

    if (!req.session.user) {
      res.status(401).json({ success: false, error: '未登录' } as ApiResponse);
      return;
    }

    const notificationId = parseInt(id, 10);
    if (Number.isNaN(notificationId)) {
      res.status(400).json({ success: false, error: '无效的通知ID' } as ApiResponse);
      return;
    }

    const notificationIndex = data.notifications.findIndex(n => n.id === notificationId);
    if (notificationIndex === -1) {
      res.status(404).json({ success: false, error: '通知不存在' } as ApiResponse);
      return;
    }

    if (data.notifications[notificationIndex].userId !== req.session.user.id) {
      res.status(403).json({ success: false, error: '无权操作他人通知' } as ApiResponse);
      return;
    }

    data.notifications[notificationIndex].isRead = true;
    await dbService.save();

    res.json({
      success: true,
      data: { notification: data.notifications[notificationIndex] },
      message: '标记已读成功',
    } as ApiResponse<{ notification: Notification }>);
  } catch (error) {
    res.status(500).json({ success: false, error: '标记已读失败' } as ApiResponse);
  }
};

export const markAllAsRead = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();

    if (!req.session.user) {
      res.status(401).json({ success: false, error: '未登录' } as ApiResponse);
      return;
    }

    const userId = req.session.user.id;
    let updatedCount = 0;

    data.notifications.forEach(notification => {
      if (notification.userId === userId && !notification.isRead) {
        notification.isRead = true;
        updatedCount++;
      }
    });

    await dbService.save();

    res.json({
      success: true,
      data: { updatedCount },
      message: `已将 ${updatedCount} 条通知标记为已读`,
    } as ApiResponse<{ updatedCount: number }>);
  } catch (error) {
    res.status(500).json({ success: false, error: '标记全部已读失败' } as ApiResponse);
  }
};
