import { Request, Response } from 'express';
import { dbService } from '../models/Database.js';
import { notificationService } from '../services/NotificationService.js';
import { validateRequired, validateScore } from '../utils/validation.js';
import type { Assignment, AssignmentWithDetails, AssignmentSubmission, ApiResponse, User } from '../../../shared/types.js';

export const getAssignments = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { courseId } = req.query;

    let assignments = data.assignments;

    if (courseId && typeof courseId === 'string') {
      const cid = parseInt(courseId, 10);
      if (!Number.isNaN(cid)) {
        assignments = assignments.filter(a => a.courseId === cid);
      }
    }

    const assignmentsWithDetails: AssignmentWithDetails[] = assignments.map(assignment => {
      const submissions = data.submissions.filter(s => s.assignmentId === assignment.id);
      const ungradedCount = submissions.filter(s => s.score === undefined).length;

      return {
        ...assignment,
        submissions,
        submissionsCount: submissions.length,
        ungradedCount,
      };
    });

    res.json({
      success: true,
      data: assignmentsWithDetails,
    } as ApiResponse<AssignmentWithDetails[]>);
  } catch (error) {
    res.status(500).json({ success: false, error: '获取作业列表失败' } as ApiResponse);
  }
};

export const createAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { courseId, title, description, deadline } = req.body as Partial<Assignment>;

    const validation = validateRequired({ courseId, title, description }, ['courseId', 'title', 'description']);
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const course = data.courses.find(c => c.id === courseId);
    if (!course) {
      res.status(404).json({ success: false, error: '课程不存在' } as ApiResponse);
      return;
    }

    const newAssignment: Assignment = {
      id: dbService.getNextId(data.assignments),
      courseId: courseId as number,
      title: title as string,
      description: description as string,
      deadline,
      createdAt: new Date().toISOString(),
    };

    data.assignments.push(newAssignment);
    await dbService.save();

    res.status(201).json({
      success: true,
      data: newAssignment,
      message: '作业布置成功',
    } as ApiResponse<Assignment>);
  } catch (error) {
    res.status(500).json({ success: false, error: '布置作业失败' } as ApiResponse);
  }
};

export const submitAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const currentUser = req.session.user;
    
    if (!currentUser || currentUser.role !== 'student') {
      res.status(403).json({ success: false, error: '只有学员可以提交作业' } as ApiResponse);
      return;
    }

    const { id: assignmentIdParam } = req.params;
    const { content, attachmentPath } = req.body as Partial<AssignmentSubmission>;
    
    const assignmentId = parseInt(assignmentIdParam, 10);

    const validation = validateRequired({ assignmentId, content }, ['assignmentId', 'content']);
    if (!validation.valid) {
      res.status(400).json({ success: false, error: validation.error } as ApiResponse);
      return;
    }

    const assignment = data.assignments.find(a => a.id === assignmentId);
    if (!assignment) {
      res.status(404).json({ success: false, error: '作业不存在' } as ApiResponse);
      return;
    }

    const studentId = currentUser.id;
    const student = data.users.find(u => u.id === studentId && u.role === 'student');
    if (!student) {
      res.status(400).json({ success: false, error: '无效的学员账号' } as ApiResponse);
      return;
    }

    const existingSubmission = data.submissions.find(
      s => s.assignmentId === assignmentId && s.studentId === studentId
    );
    if (existingSubmission) {
      res.status(400).json({ success: false, error: '您已提交过该作业' } as ApiResponse);
      return;
    }

    const newSubmission: AssignmentSubmission = {
      id: dbService.getNextId(data.submissions),
      assignmentId: assignmentId as number,
      studentId: studentId as number,
      content: content as string,
      attachmentPath,
      submittedAt: new Date().toISOString(),
    };

    data.submissions.push(newSubmission);
    await dbService.save();

    const course = data.courses.find(c => c.id === assignment.courseId);
    const instructor = course ? data.users.find(u => u.id === course.instructorId) : undefined;
    if (instructor) {
      const ungradedCount = data.submissions.filter(
        s => s.assignmentId === assignmentId && s.score === undefined
      ).length;
      await notificationService.sendAssignmentNotification(assignment, instructor, ungradedCount);
    }

    res.status(201).json({
      success: true,
      data: newSubmission,
      message: '作业提交成功',
    } as ApiResponse<AssignmentSubmission>);
  } catch (error) {
    res.status(500).json({ success: false, error: '提交作业失败' } as ApiResponse);
  }
};

export const gradeAssignment = async (req: Request, res: Response): Promise<void> => {
  try {
    await dbService.init();
    const data = dbService.getData();
    const { submissionId } = req.params;
    const { score, feedback } = req.body as Partial<AssignmentSubmission>;

    const submissionIdNum = parseInt(submissionId, 10);
    if (Number.isNaN(submissionIdNum)) {
      res.status(400).json({ success: false, error: '无效的提交ID' } as ApiResponse);
      return;
    }

    const submissionIndex = data.submissions.findIndex(s => s.id === submissionIdNum);
    if (submissionIndex === -1) {
      res.status(404).json({ success: false, error: '提交记录不存在' } as ApiResponse);
      return;
    }

    const scoreValidation = validateScore(score as number);
    if (!scoreValidation.valid) {
      res.status(400).json({ success: false, error: scoreValidation.error } as ApiResponse);
      return;
    }

    data.submissions[submissionIndex].score = score as number;
    data.submissions[submissionIndex].feedback = feedback;
    data.submissions[submissionIndex].gradedAt = new Date().toISOString();

    await dbService.save();

    res.json({
      success: true,
      data: data.submissions[submissionIndex],
      message: '作业批阅成功',
    } as ApiResponse<AssignmentSubmission>);
  } catch (error) {
    res.status(500).json({ success: false, error: '批阅作业失败' } as ApiResponse);
  }
};
