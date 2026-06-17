import { Request, Response } from 'express';
import { dbService } from '../models/Database.js';
import { notificationService } from '../services/NotificationService.js';
import { validateRequired, validateEnrollmentDeadline } from '../utils/validation.js';
import type { Enrollment, EnrollmentWithDetails, EnrollmentStatus, ApiResponse, User } from '../../../shared/types.js';

export const getEnrollments = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { courseId, studentId, status } = req.query;

    let enrollments = data.enrollments;

    if (courseId && typeof courseId === 'string') {
      const cid = parseInt(courseId, 10);
      if (!Number.isNaN(cid)) {
        enrollments = enrollments.filter(e => e.courseId === cid);
      }
    }

    if (studentId && typeof studentId === 'string') {
      const sid = parseInt(studentId, 10);
      if (!Number.isNaN(sid)) {
        enrollments = enrollments.filter(e => e.studentId === sid);
      }
    }

    if (status && typeof status === 'string') {
      const validStatuses: EnrollmentStatus[] = ['pending', 'approved', 'rejected', 'completed'];
      if (!validStatuses.includes(status as EnrollmentStatus)) {
        res.status(400).json({ success: false, error: '无效的状态类型' } as ApiResponse);
        return;
      }
      enrollments = enrollments.filter(e => e.status === status);
    }

    const enrollmentsWithDetails: EnrollmentWithDetails[] = enrollments.map(enrollment => {
      const course = data.courses.find(c => c.id === enrollment.courseId);
      const student = data.users.find(u => u.id === enrollment.studentId);

      return {
        ...enrollment,
        course,
        student,
      };
    });

    res.json({
      success: true,
      data: enrollmentsWithDetails,
    } as ApiResponse<EnrollmentWithDetails[]>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取报名列表失败' } as ApiResponse);
  }
};

export const enroll = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const currentUser = req.session.user;
    
    if (!currentUser || currentUser.role !== 'student') {
      res.status(403).json({ success: false, error: '只有学员可以报名课程' } as ApiResponse);
      return;
    }

    const { courseId } = req.body as Partial<Enrollment>;

    const validation = validateRequired({ courseId }, ['courseId']);
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const course = data.courses.find(c => c.id === courseId);
    if (!course) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    if (course.status !== 'published') {
      res.status(400).json({ success: false, error: '该课程未发布，无法报名' } as ApiResponse);
      return;
    }

    const deadlineValidation = validateEnrollmentDeadline(course.enrollmentDeadline);
    if (!deadlineValidation.valid) {
      res.status(400).json({ success: false, error: deadlineValidation.error } as ApiResponse);
      return;
    }

    const studentId = currentUser.id;
    const student = data.users.find(u => u.id === studentId && u.role === 'student');
    if (!student) {
      res.status(400).json({ success: false, error: '无效的学员账号' } as ApiResponse);
      return;
    }

    const existingEnrollment = data.enrollments.find(
      e => e.courseId === courseId && e.studentId === studentId
    );
    if (existingEnrollment) {
      res.status(400).json({ success: false, error: '您已报名该课程，请勿重复报名' } as ApiResponse);
      return;
    }

    const currentEnrollments = data.enrollments.filter(
      e => e.courseId === courseId && e.status !== 'rejected'
    );
    if (currentEnrollments.length >= course.maxStudents) {
      res.status(400).json({ success: false, error: '该课程报名人数已满' } as ApiResponse);
      return;
    }

    const newEnrollment: Enrollment = {
      id: dbService.getNextId(data.enrollments),
      courseId: courseId as number,
      studentId: studentId as number,
      status: 'approved',
      enrolledAt: new Date().toISOString(),
    };

    data.enrollments.push(newEnrollment);
    await dbService.save();

    await notificationService.sendEnrollmentConfirmation(newEnrollment, student, course);

    res.status(201).json({
      success: true,
      data: newEnrollment,
      message: '报名成功',
    } as ApiResponse<Enrollment>);
  } catch (error) {
    res.status(500).json({ success: false, error: '报名失败' } as ApiResponse);
  }
};

export const updateEnrollmentStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;
    const { status } = req.body as { status?: EnrollmentStatus };

    const enrollmentId = parseInt(id, 10);
    if (Number.isNaN(enrollmentId)) {
      res.status(400).json({ success: false, error: '无效的报名ID' } as ApiResponse);
      return;
    }

    const enrollmentIndex = data.enrollments.findIndex(e => e.id === enrollmentId);
    if (enrollmentIndex === -1) {
      res.status(404).json({ success: false, error: '报名记录不存在' } as ApiResponse);
      return;
    }

    const validStatuses: EnrollmentStatus[] = ['pending', 'approved', 'rejected', 'completed'];
    if (!status || !validStatuses.includes(status)) {
      res.status(400).json({ success: false, error: '无效的状态类型' } as ApiResponse);
      return;
    }

    data.enrollments[enrollmentIndex].status = status;
    await dbService.save();

    res.json({
      success: true,
      data: data.enrollments[enrollmentIndex],
      message: '状态更新成功',
    } as ApiResponse<Enrollment>);
  } catch (error) {
    res.status(500).json({ success: false, error: '更新状态失败' } as ApiResponse);
  }
};

export const cancelEnrollment = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { id } = req.params;

    const enrollmentId = parseInt(id, 10);
    if (Number.isNaN(enrollmentId)) {
      res.status(400).json({ success: false, error: '无效的报名ID' } as ApiResponse);
      return;
    }

    const enrollmentIndex = data.enrollments.findIndex(e => e.id === enrollmentId);
    if (enrollmentIndex === -1) {
      res.status(404).json({ success: false, error: '报名记录不存在' } as ApiResponse);
      return;
    }

    const enrollment = data.enrollments[enrollmentIndex];
    if (enrollment.status === 'completed') {
      res.status(400).json({ success: false, error: '已完成的课程无法取消报名' } as ApiResponse);
      return;
    }

    data.enrollments.splice(enrollmentIndex, 1);
    await dbService.save();

    res.json({
      success: true,
      message: '取消报名成功',
    } as ApiResponse);
  } catch (error) {
    res.status(500).json({ success: false, error: '取消报名失败' } as ApiResponse);
  }
};
